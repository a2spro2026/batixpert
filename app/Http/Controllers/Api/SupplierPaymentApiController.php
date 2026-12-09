<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\PaginatesPaymentList;
use App\Http\Controllers\Controller;
use App\Models\ClientPayment;
use App\Models\PurchaseOrder;
use App\Models\SupplierPayment;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SupplierPaymentApiController extends Controller
{
    use PaginatesPaymentList;

    private const STATUTS = ['Inst', 'Payé', 'Report', 'Imp', 'Dévalidé'];

    public function index(Request $request)
    {
        $query = SupplierPayment::with(['supplier', 'allocations.purchaseOrder']);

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
        if ($request->filled('tresorerie')) {
            $name = trim((string) $request->tresorerie);
            $query->whereRaw('LOWER(tresorerie) = ?', [mb_strtolower($name)]);
        }
        if ($request->filled('mois')) {
            // mois = YYYY-MM
            $mois = $request->mois;
            if (preg_match('/^\d{4}-\d{2}$/', $mois)) {
                [$year, $month] = explode('-', $mois);
                $query->whereYear('payment_date', $year)->whereMonth('payment_date', $month);
            }
        }

        [$payments, $pagination] = $this->paginatedPayments($query, $request);

        $allForTotals = SupplierPayment::query();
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

    public function show(SupplierPayment $supplierPayment)
    {
        return response()->json([
            'data' => $this->formatPayment($supplierPayment->load(['supplier', 'allocations.purchaseOrder'])),
        ]);
    }

    public function meta()
    {
        return response()->json([
            'next_ref' => $this->nextReference(),
            'date' => now()->format('d/m/Y'),
            'date_raw' => now()->format('Y-m-d'),
            'statuts' => self::STATUTS,
            'tresoreries' => SupplierPayment::query()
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
            'supplier_id' => 'required|exists:suppliers,id',
        ]);

        $orders = PurchaseOrder::with(['supplier', 'paymentAllocations.payment'])
            ->where('supplier_id', $request->supplier_id)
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
            'supplier_id' => 'required|exists:suppliers,id',
            'reglement' => 'nullable|in:Esp,Chq,Eff,Vir,Vers',
            'numero' => 'nullable|string|max:50',
            'banque' => 'nullable|string|max:100',
            'nom_tire' => 'nullable|string|max:150',
            'montant' => 'required|numeric|min:0.01',
            'tresorerie' => 'nullable|string|max:255',
            'date_decaissement' => 'nullable|date',
            'remarque' => 'nullable|string|max:1000',
            'statut' => 'nullable|in:'.implode(',', self::STATUTS),
            'imported_client_payment_ids' => 'nullable|array',
            'imported_client_payment_ids.*' => 'integer|exists:client_payments,id',
            'allocations' => 'required|array|min:1',
            'allocations.*.purchase_order_id' => 'required|exists:purchase_orders,id',
            'allocations.*.amount' => 'nullable|numeric|min:0',
            'allocations.*.action' => 'nullable|in:Inst,Payé,Report,Imp,Dévalidé',
        ]);

        $payment = DB::transaction(function () use ($validated, $request) {
            $importedIds = collect($validated['imported_client_payment_ids'] ?? [])->unique()->values();

            if ($importedIds->isNotEmpty()) {
                $alreadyUsed = ClientPayment::whereIn('id', $importedIds)
                    ->whereNotNull('endosse_supplier_payment_id')
                    ->exists();
                if ($alreadyUsed) {
                    abort(422, 'Un ou plusieurs règlements clients ont déjà été endossés');
                }
            }

            $orderIds = collect($validated['allocations'])->pluck('purchase_order_id')->all();
            $orders = PurchaseOrder::with(['paymentAllocations.payment'])
                ->whereIn('id', $orderIds)
                ->where('supplier_id', $validated['supplier_id'])
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($orders->count() !== count($orderIds)) {
                abort(422, 'Certaines commandes sont invalides pour ce fournisseur');
            }

            $paymentAmount = round((float) $validated['montant'], 2);
            $remaining = $paymentAmount;
            $built = [];

            // Statut selon le type : Esp/Vir/Vers → Payé ; Chq/Eff → Inst (à changer à la main)
            $statut = $validated['statut'] ?? PaymentSettlement::defaultStatutForReglement($validated['reglement'] ?? null);

            $allocationRows = array_values($validated['allocations']);
            $allocCount = count($allocationRows);

            foreach ($allocationRows as $index => $row) {
                $order = $orders->get($row['purchase_order_id']);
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

            $payment = SupplierPayment::create([
                'reference' => 'RF-PENDING',
                'payment_date' => $validated['payment_date'],
                'supplier_id' => $validated['supplier_id'],
                'reglement' => $validated['reglement'] ?? null,
                'numero' => $validated['numero'] ?? null,
                'banque' => $validated['banque'] ?? null,
                'nom_tire' => $validated['nom_tire'] ?? null,
                'montant' => $paymentAmount,
                'tresorerie' => isset($validated['tresorerie']) && trim((string) $validated['tresorerie']) !== ''
                    ? trim((string) $validated['tresorerie'])
                    : null,
                'date_decaissement' => $validated['date_decaissement'] ?? null,
                'remarque' => $validated['remarque'] ?? null,
                'total_ttc' => $totalTtc,
                'solde_ttc' => round($soldeAvant - $paymentAmount, 2),
                'statut' => $statut,
                'user_id' => $request->user()->id,
            ]);

            $payment->update(['reference' => $this->referenceFor($payment->id)]);

            foreach ($built as $row) {
                $payment->allocations()->create([
                    'purchase_order_id' => $row['order']->id,
                    'amount' => $row['amount'],
                    'action' => $row['action'],
                ]);

                // Le bon suit son règlement (un seul) ou agrège ses règlements (ventilation)
                $row['order']->syncPaymentAction();
            }

            if ($importedIds->isNotEmpty()) {
                ClientPayment::whereIn('id', $importedIds)
                    ->whereNull('endosse_supplier_payment_id')
                    ->update(['endosse_supplier_payment_id' => $payment->id]);
            }

            return $payment->fresh(['supplier', 'allocations.purchaseOrder']);
        });

        return response()->json([
            'message' => 'Règlement enregistré',
            'data' => $this->formatPayment($payment),
        ], 201);
    }

    public function update(Request $request, SupplierPayment $supplierPayment)
    {
        $validated = $request->validate([
            'payment_date' => 'sometimes|required|date',
            'supplier_id' => 'sometimes|required|exists:suppliers,id',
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

        if (array_key_exists('tresorerie', $validated)) {
            $validated['tresorerie'] = ($validated['tresorerie'] === null || trim((string) $validated['tresorerie']) === '')
                ? null
                : trim((string) $validated['tresorerie']);
        }

        $supplierPayment->update($validated);

        // Si le montant du chèque change et qu'il n'y a qu'une ventilation, on la suit (surplus inclus).
        if (array_key_exists('montant', $validated)) {
            $supplierPayment->load('allocations.purchaseOrder');
            if ($supplierPayment->allocations->count() === 1) {
                $alloc = $supplierPayment->allocations->first();
                $alloc->update(['amount' => round((float) $validated['montant'], 2)]);
                $alloc->purchaseOrder?->syncPaymentAction();
            }
        }

        if (array_key_exists('statut', $validated)) {
            $this->syncPaymentOrders($supplierPayment);
        }

        return response()->json([
            'message' => 'Règlement mis à jour',
            'data' => $this->formatPayment($supplierPayment->fresh(['supplier', 'allocations.purchaseOrder'])),
        ]);
    }

    public function updateStatut(Request $request, SupplierPayment $supplierPayment)
    {
        $validated = $request->validate([
            'statut' => 'required|in:'.implode(',', self::STATUTS),
        ]);

        $supplierPayment->update(['statut' => $validated['statut']]);
        $this->syncPaymentOrders($supplierPayment);

        return response()->json([
            'message' => 'Statut mis à jour',
            'data' => $this->formatPayment($supplierPayment->fresh(['supplier', 'allocations.purchaseOrder'])),
        ]);
    }

    public function updateAction(Request $request, PurchaseOrder $purchaseOrder)
    {
        $validated = $request->validate([
            'payment_action' => 'required|in:Inst,Payé,Report,Imp,Dévalidé',
        ]);

        $paidFromAlloc = $purchaseOrder->effectiveMontantPaye();
        $total = round((float) $purchaseOrder->total_ttc, 2);
        $action = $validated['payment_action'];

        if ($action === 'Payé' && $paidFromAlloc + 0.009 < $total) {
            return response()->json([
                'message' => 'Bon non soldé : payé '.number_format($paidFromAlloc, 2, '.', '')
                    .' / '.number_format($total, 2, '.', '')
                    .' (reste '.number_format(max($total - $paidFromAlloc, 0), 2, '.', '').')',
                'data' => $this->formatOrder($purchaseOrder->fresh('supplier')),
            ], 422);
        }

        $purchaseOrder->update([
            'montant_paye' => $paidFromAlloc,
            'payment_action' => $action,
        ]);

        return response()->json($this->formatOrder($purchaseOrder->fresh('supplier')));
    }

    public function destroy(SupplierPayment $supplierPayment)
    {
        DB::transaction(function () use ($supplierPayment) {
            $supplierPayment->load('allocations.purchaseOrder');

            $orders = [];
            foreach ($supplierPayment->allocations as $allocation) {
                if ($allocation->purchaseOrder) {
                    $orders[$allocation->purchaseOrder->id] = $allocation->purchaseOrder;
                }
                $allocation->delete();
            }

            ClientPayment::where('endosse_supplier_payment_id', $supplierPayment->id)
                ->update(['endosse_supplier_payment_id' => null]);

            $supplierPayment->delete();

            foreach ($orders as $order) {
                $order->syncPaymentAction();
            }
        });

        return response()->json(['message' => 'Règlement supprimé']);
    }

    /** Statut du règlement changé : recalcule les bons concernés. */
    private function syncPaymentOrders(SupplierPayment $supplierPayment): void
    {
        $supplierPayment->load('allocations.purchaseOrder');
        foreach ($supplierPayment->allocations as $allocation) {
            $allocation->purchaseOrder?->syncPaymentAction();
        }
    }

    private function nextReference(): string
    {
        return $this->referenceFor((SupplierPayment::max('id') ?? 0) + 1);
    }

    private function referenceFor(int $id): string
    {
        return 'RF-'.str_pad((string) $id, 4, '0', STR_PAD_LEFT);
    }

    private function formatOrder(PurchaseOrder $order): array
    {
        $montantBon = round((float) $order->total_ttc, 2);
        $montantPaye = $order->effectiveMontantPaye();
        $solde = $order->computeSolde();
        $paymentAction = $order->payment_action ?: 'Inst';
        if ($paymentAction === 'Payé' && ! ($montantBon > 0 && $montantPaye + 0.009 >= $montantBon)) {
            $paymentAction = 'Inst';
        }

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
            'supplier_id' => $order->supplier_id,
            'fournisseur' => $order->supplier?->name,
            'client_livre' => $order->client_livre,
            'montant_bon' => number_format($montantBon, 2, '.', ''),
            'montant_paye' => number_format($montantPaye, 2, '.', ''),
            'solde' => number_format($solde, 2, '.', ''),
            'payment_action' => $paymentAction,
            'status' => $order->status,
        ];
    }

    private function formatPayment(SupplierPayment $payment): array
    {
        $payment->loadMissing(['supplier', 'allocations.purchaseOrder']);

        return [
            'id' => $payment->id,
            'reference' => $payment->reference,
            'payment_date' => $payment->payment_date?->format('d/m/Y'),
            'payment_date_raw' => $payment->payment_date?->format('Y-m-d'),
            'supplier_id' => $payment->supplier_id,
            'fournisseur' => $payment->supplier?->name,
            'reglement' => $payment->reglement,
            'numero' => $payment->numero,
            'banque' => $payment->banque,
            'nom_tire' => $payment->nom_tire,
            'montant' => number_format((float) $payment->montant, 2, '.', ''),
            'tresorerie' => $payment->tresorerie ? trim((string) $payment->tresorerie) : null,
            'date_decaissement' => $payment->date_decaissement?->format('d/m/Y'),
            'date_decaissement_raw' => $payment->date_decaissement?->format('Y-m-d'),
            'remarque' => $payment->remarque,
            'total_ttc' => number_format((float) $payment->total_ttc, 2, '.', ''),
            'solde_ttc' => number_format((float) $payment->solde_ttc, 2, '.', ''),
            'statut' => $payment->statut ?: 'Inst',
            'allocations' => $payment->allocations->map(fn ($a) => [
                'id' => $a->id,
                'purchase_order_id' => $a->purchase_order_id,
                'bon' => $a->purchaseOrder?->reference,
                'amount' => number_format((float) $a->amount, 2, '.', ''),
                'action' => $a->action,
            ])->values()->all(),
        ];
    }
}
