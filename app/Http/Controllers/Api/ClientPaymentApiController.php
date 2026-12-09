<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\PaginatesPaymentList;
use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientPayment;
use App\Models\SaleOrder;
use App\Models\SupplierPayment;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClientPaymentApiController extends Controller
{
    use PaginatesPaymentList;

    private const STATUTS = ['Inst', 'Payé', 'Report', 'Imp', 'Dévalidé'];

    public function index(Request $request)
    {
        $query = ClientPayment::with(['client', 'allocations.saleOrder']);

        if ($request->filled('statut')) {
            $query->where('statut', $request->statut);
        }
        if ($request->filled('numero')) {
            $query->where('numero', 'like', '%'.$request->numero.'%');
        }
        if ($request->filled('banque')) {
            $query->where('banque', $request->banque);
        }
        if ($request->filled('montant')) {
            $query->where('montant', (float) str_replace(',', '.', $request->montant));
        }
        if ($request->filled('mois') && preg_match('/^\d{4}-\d{2}$/', $request->mois)) {
            [$year, $month] = explode('-', $request->mois);
            $query->whereYear('payment_date', $year)->whereMonth('payment_date', $month);
        }
        if ($request->filled('client_id')) {
            $query->where('client_id', $request->client_id);
        }
        if ($request->filled('tresorerie')) {
            $query->where('tresorerie', mb_strtoupper(trim((string) $request->tresorerie)));
        }

        if ($request->boolean('available_for_import')) {
            $query->whereNull('endosse_supplier_payment_id')
                ->where('statut', '!=', 'Dévalidé');
        }

        [$payments, $pagination] = $this->paginatedPayments($query, $request);

        $allForTotals = ClientPayment::query();
        $totalReglement = round((float) (clone $allForTotals)->sum('montant'), 2);
        $totalDecaisse = round((float) (clone $allForTotals)->where('statut', 'Payé')->sum('montant'), 2);
        $totalImpaye = round((float) (clone $allForTotals)->where('statut', 'Imp')->sum('montant'), 2);

        return response()->json([
            'data' => $payments->map(fn ($p) => $this->formatPayment($p))->values()->all(),
            'meta' => array_merge([
                'total_reglement' => number_format($totalReglement, 2, '.', ''),
                'total_decaisse' => number_format($totalDecaisse, 2, '.', ''),
                'total_impaye' => number_format($totalImpaye, 2, '.', ''),
            ], $pagination ?? []),
        ]);
    }

    public function show(ClientPayment $clientPayment)
    {
        return response()->json([
            'data' => $this->formatPayment($clientPayment->load(['client', 'allocations.saleOrder'])),
        ]);
    }

    public function meta()
    {
        return response()->json([
            'next_ref' => $this->nextReference(),
            'date' => now()->format('d/m/Y'),
            'date_raw' => now()->format('Y-m-d'),
            'statuts' => self::STATUTS,
            'tresoreries' => ClientPayment::query()
                ->whereNotNull('tresorerie')
                ->where('tresorerie', '!=', '')
                ->distinct()
                ->orderBy('tresorerie')
                ->pluck('tresorerie')
                ->map(fn ($t) => mb_strtoupper((string) $t))
                ->unique()
                ->values()
                ->all(),
        ]);
    }

    public function orders(Request $request)
    {
        $request->validate([
            'client_id' => 'required|exists:clients,id',
        ]);

        $orders = SaleOrder::with(['client', 'paymentAllocations.payment'])
            ->where('client_id', $request->client_id)
            ->where('status', '!=', 'annule')
            ->latest('order_date')
            ->get()
            ->map(fn ($o) => $this->formatOrder($o))
            ->filter(fn (array $o) => (float) $o['solde'] > 0.009)
            ->values();

        $totalTtc = round($orders->sum(fn ($o) => (float) $o['montant_bon']), 2);
        $soldeTtc = round($orders->sum(fn ($o) => (float) $o['solde']), 2);

        return response()->json([
            'data' => $orders,
            'meta' => [
                'total_ttc' => number_format($totalTtc, 2, '.', ''),
                'solde_ttc' => number_format($soldeTtc, 2, '.', ''),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'payment_date' => 'required|date',
            'client_id' => 'required|exists:clients,id',
            'reglement' => 'nullable|in:Esp,Chq,Eff,Vir,Vers',
            'numero' => 'nullable|string|max:50',
            'banque' => 'nullable|string|max:100',
            'nom_tire' => 'nullable|string|max:150',
            'montant' => 'required|numeric|min:0.01',
            'tresorerie' => 'nullable|string|max:255',
            'date_decaissement' => 'nullable|date',
            'remarque' => 'nullable|string|max:1000',
            'statut' => 'nullable|in:'.implode(',', self::STATUTS),
            'allocations' => 'required|array|min:1',
            'allocations.*.sales_order_id' => 'required|exists:sales_orders,id',
            'allocations.*.amount' => 'nullable|numeric|min:0',
            'allocations.*.action' => 'nullable|in:Inst,Payé,Report,Imp,Dévalidé',
        ]);

        $payment = DB::transaction(function () use ($validated, $request) {
            $orderIds = collect($validated['allocations'])->pluck('sales_order_id')->all();
            $orders = SaleOrder::with(['client', 'paymentAllocations.payment'])
                ->whereIn('id', $orderIds)
                ->where('client_id', $validated['client_id'])
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($orders->count() !== count($orderIds)) {
                abort(422, 'Certaines commandes sont invalides pour ce client');
            }

            $paymentAmount = round((float) $validated['montant'], 2);
            $remaining = $paymentAmount;
            $built = [];

            // Statut selon le type : Esp/Vir/Vers → Payé ; Chq/Eff → Inst (à changer à la main)
            $statut = $validated['statut'] ?? PaymentSettlement::defaultStatutForReglement($validated['reglement'] ?? null);

            $allocationRows = array_values($validated['allocations']);
            $allocCount = count($allocationRows);

            foreach ($allocationRows as $index => $row) {
                $order = $orders->get($row['sales_order_id']);
                $action = $statut === 'Payé' ? 'Payé' : 'Inst';
                $due = $order->computeSolde();

                $explicit = array_key_exists('amount', $row) && $row['amount'] !== null && $row['amount'] !== ''
                    ? round((float) $row['amount'], 2)
                    : null;

                // Dernier bon : reçoit le reliquat / surplus (montant réel du règlement, sans plafonner au solde).
                $isLast = $index === $allocCount - 1;
                if ($explicit !== null) {
                    $applied = $explicit;
                } else {
                    $applied = $isLast ? $remaining : round(min($due, $remaining), 2);
                }

                if ($applied > 0) {
                    $remaining = round($remaining - $applied, 2);
                }

                $built[] = [
                    'order' => $order,
                    'amount' => max($applied, 0),
                    'action' => $action,
                ];
            }

            $totalTtc = round($orders->sum(fn ($o) => (float) $o->total_ttc), 2);
            $soldeAvant = round($orders->sum(fn ($o) => $o->computeSolde()), 2);

            $client = Client::find($validated['client_id']);
            $first = $orders->first();

            $payment = ClientPayment::create([
                'reference' => 'RC-PENDING',
                'payment_date' => $validated['payment_date'],
                'client_id' => $validated['client_id'],
                'client_name' => $client?->name,
                'ville_chantier' => $first?->city,
                'chantier_type' => null,
                'montant_total' => $totalTtc,
                'reglement' => $validated['reglement'] ?? null,
                'numero' => $validated['numero'] ?? null,
                'banque' => $validated['banque'] ?? null,
                'nom_tire' => $validated['nom_tire'] ?? null,
                'montant' => $paymentAmount,
                'tresorerie' => isset($validated['tresorerie']) && $validated['tresorerie'] !== ''
                    ? mb_strtoupper(trim((string) $validated['tresorerie']))
                    : null,
                'date_decaissement' => $validated['date_decaissement'] ?? null,
                'remarque' => $validated['remarque'] ?? null,
                'solde' => round($soldeAvant - $paymentAmount, 2),
                'statut' => $statut,
                'user_id' => $request->user()->id,
            ]);

            $payment->update(['reference' => $this->referenceFor($payment->id)]);

            foreach ($built as $row) {
                $payment->allocations()->create([
                    'sales_order_id' => $row['order']->id,
                    'client_order_id' => null,
                    'amount' => $row['amount'],
                    'action' => $row['action'],
                ]);

                // Le bon suit son règlement (un seul) ou agrège ses règlements (ventilation)
                $row['order']->syncPaymentAction();
            }

            return $payment->fresh(['client', 'allocations.saleOrder']);
        });

        return response()->json([
            'message' => 'Règlement enregistré',
            'data' => $this->formatPayment($payment),
        ], 201);
    }

    public function update(Request $request, ClientPayment $clientPayment)
    {
        $validated = $request->validate([
            'payment_date' => 'sometimes|required|date',
            'client_id' => 'sometimes|required|exists:clients,id',
            'reglement' => 'nullable|in:Esp,Chq,Eff,Vir,Vers',
            'numero' => 'nullable|string|max:50',
            'banque' => 'nullable|string|max:100',
            'nom_tire' => 'nullable|string|max:150',
            'montant' => 'sometimes|required|numeric|min:0.01',
            'tresorerie' => 'nullable|string|max:255',
            'date_decaissement' => 'nullable|date',
            'remarque' => 'nullable|string|max:1000',
            'statut' => 'nullable|in:'.implode(',', self::STATUTS),
        ]);

        if (isset($validated['client_id'])) {
            $validated['client_name'] = Client::find($validated['client_id'])?->name;
        }

        if (array_key_exists('tresorerie', $validated)) {
            $validated['tresorerie'] = ($validated['tresorerie'] === null || $validated['tresorerie'] === '')
                ? null
                : mb_strtoupper(trim((string) $validated['tresorerie']));
        }

        DB::transaction(function () use ($clientPayment, $validated) {
            $clientPayment->update($validated);

            // Si le montant du chèque change et qu'il n'y a qu'une ventilation, on la suit (surplus inclus).
            if (array_key_exists('montant', $validated)) {
                $clientPayment->load('allocations.saleOrder');
                if ($clientPayment->allocations->count() === 1) {
                    $alloc = $clientPayment->allocations->first();
                    $alloc->update(['amount' => round((float) $validated['montant'], 2)]);
                    $alloc->saleOrder?->syncPaymentAction();
                }
            }

            if (array_key_exists('statut', $validated)) {
                $this->propagateStatut($clientPayment, $validated['statut']);
            }
        });

        return response()->json([
            'message' => 'Règlement mis à jour',
            'data' => $this->formatPayment($clientPayment->fresh(['client', 'allocations.saleOrder'])),
        ]);
    }

    public function updateStatut(Request $request, ClientPayment $clientPayment)
    {
        $validated = $request->validate([
            'statut' => 'required|in:'.implode(',', self::STATUTS),
        ]);

        DB::transaction(function () use ($clientPayment, $validated) {
            $clientPayment->update(['statut' => $validated['statut']]);
            $this->propagateStatut($clientPayment, $validated['statut']);
        });

        return response()->json([
            'message' => 'Statut mis à jour',
            'data' => $this->formatPayment($clientPayment->fresh(['client', 'allocations.saleOrder'])),
        ]);
    }

    public function updateAction(Request $request, SaleOrder $sales_order)
    {
        $validated = $request->validate([
            'payment_action' => 'required|in:Inst,Payé,Report,Imp,Dévalidé',
        ]);

        // Recalcule le payé depuis les allocations effectives (hors Imp / Dévalidé / Report)
        $paidFromAlloc = $sales_order->effectiveMontantPaye();
        $total = round((float) $sales_order->total_ttc, 2);
        $action = $validated['payment_action'];

        // Payé = soldé uniquement si les règlements couvrent le montant du bon
        if ($action === 'Payé' && $paidFromAlloc + 0.009 < $total) {
            return response()->json([
                'message' => 'Bon non soldé : payé '.number_format($paidFromAlloc, 2, '.', '')
                    .' / '.number_format($total, 2, '.', '')
                    .' (reste '.number_format(max($total - $paidFromAlloc, 0), 2, '.', '').')',
                'data' => $this->formatOrder($sales_order->fresh('client')),
            ], 422);
        }

        $sales_order->update([
            'montant_paye' => $paidFromAlloc,
            'payment_action' => $action,
        ]);

        return response()->json($this->formatOrder($sales_order->fresh('client')));
    }

    public function destroy(ClientPayment $clientPayment)
    {
        DB::transaction(function () use ($clientPayment) {
            $clientPayment->load(['allocations.saleOrder', 'allocations.clientOrder']);

            $saleOrders = [];
            foreach ($clientPayment->allocations as $allocation) {
                $order = $allocation->saleOrder ?: $allocation->clientOrder;
                if ($allocation->saleOrder) {
                    $saleOrders[$allocation->saleOrder->id] = $allocation->saleOrder;
                } elseif ($order && isset($order->montant_paye)) {
                    $newPaid = round(max((float) ($order->montant_paye ?? 0) - (float) $allocation->amount, 0), 2);
                    $orderTotal = round((float) $order->total_ttc, 2);
                    $order->update([
                        'montant_paye' => $newPaid,
                        'payment_action' => ($orderTotal > 0 && $newPaid + 0.009 >= $orderTotal) ? 'Payé' : 'Inst',
                    ]);
                }
                $allocation->delete();
            }

            $clientPayment->delete();

            foreach ($saleOrders as $saleOrder) {
                $saleOrder->syncPaymentAction();
            }
        });

        return response()->json(['message' => 'Règlement supprimé']);
    }

    /** Statut changé : recalcule les bons liés + règlement fournisseur endossé (même statut). */
    private function propagateStatut(ClientPayment $clientPayment, string $statut): void
    {
        $clientPayment->load('allocations.saleOrder');
        foreach ($clientPayment->allocations as $allocation) {
            $allocation->saleOrder?->syncPaymentAction();
        }

        if ($clientPayment->endosse_supplier_payment_id) {
            $supplierPayment = SupplierPayment::find($clientPayment->endosse_supplier_payment_id);
            if ($supplierPayment) {
                $supplierPayment->update(['statut' => $statut]);
                $supplierPayment->load('allocations.purchaseOrder');
                foreach ($supplierPayment->allocations as $allocation) {
                    $allocation->purchaseOrder?->syncPaymentAction();
                }
            }
        }
    }

    private function nextReference(): string
    {
        return $this->referenceFor((ClientPayment::max('id') ?? 0) + 1);
    }

    private function referenceFor(int $id): string
    {
        return 'RC-'.str_pad((string) $id, 4, '0', STR_PAD_LEFT);
    }

    private function formatOrder(SaleOrder $order): array
    {
        $montantBon = round((float) $order->total_ttc, 2);
        $montantPaye = $order->effectiveMontantPaye();
        $solde = $order->computeSolde();
        $paymentAction = $order->payment_action ?: 'Inst';
        if ($paymentAction === 'Payé' && ! ($montantBon > 0 && $montantPaye + 0.009 >= $montantBon)) {
            $paymentAction = 'Inst';
        }

        // Resynchronise si dérive (ex. forçage Payé sans règlement)
        if (
            round((float) ($order->montant_paye ?? 0), 2) !== $montantPaye
            || ($order->payment_action ?: 'Inst') !== $paymentAction
        ) {
            $order->forceFill([
                'montant_paye' => $montantPaye,
                'payment_action' => $paymentAction,
            ])->saveQuietly();
        }

        return [
            'id' => $order->id,
            'reference' => $order->reference,
            'order_date' => $order->order_date?->format('d/m/Y'),
            'order_date_raw' => $order->order_date?->format('Y-m-d'),
            'client_id' => $order->client_id,
            'client' => $order->client?->name,
            'client_livre' => $order->address ?: $order->city,
            'fournisseur' => $order->fournisseur,
            'ville' => $order->city,
            'address' => $order->address,
            'montant_bon' => number_format($montantBon, 2, '.', ''),
            'montant_paye' => number_format($montantPaye, 2, '.', ''),
            'solde' => number_format($solde, 2, '.', ''),
            'payment_action' => $paymentAction,
            'status' => $order->status,
        ];
    }

    private function formatPayment(ClientPayment $payment): array
    {
        $payment->loadMissing(['client', 'allocations.saleOrder', 'allocations.clientOrder']);

        return [
            'id' => $payment->id,
            'reference' => $payment->reference,
            'payment_date' => $payment->payment_date?->format('d/m/Y'),
            'payment_date_raw' => $payment->payment_date?->format('Y-m-d'),
            'client_id' => $payment->client_id,
            'client' => $payment->client_name ?: $payment->client?->name,
            'reglement' => $payment->reglement,
            'numero' => $payment->numero,
            'banque' => $payment->banque,
            'nom_tire' => $payment->nom_tire,
            'montant' => number_format((float) $payment->montant, 2, '.', ''),
            'tresorerie' => $payment->tresorerie ? mb_strtoupper((string) $payment->tresorerie) : null,
            'date_decaissement' => $payment->date_decaissement?->format('d/m/Y'),
            'date_decaissement_raw' => $payment->date_decaissement?->format('Y-m-d'),
            'remarque' => $payment->remarque,
            'total_ttc' => number_format((float) $payment->montant_total, 2, '.', ''),
            'solde_ttc' => number_format((float) $payment->solde, 2, '.', ''),
            'statut' => $payment->statut ?: 'Inst',
            'endosse' => (bool) $payment->endosse_supplier_payment_id,
            'endosse_supplier_payment_id' => $payment->endosse_supplier_payment_id,
            'allocations' => $payment->allocations->map(fn ($a) => [
                'id' => $a->id,
                'sales_order_id' => $a->sales_order_id,
                'bon' => $a->saleOrder?->reference ?: $a->clientOrder?->reference,
                'amount' => number_format((float) $a->amount, 2, '.', ''),
                'action' => $a->action,
            ])->values()->all(),
        ];
    }
}
