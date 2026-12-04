<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientPayment;
use App\Models\SaleOrder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClientPortalApiController extends Controller
{
    public function orders(Request $request)
    {
        /** @var Client $client */
        $client = $this->partner($request, 'portal.orders');
        $year = $request->filled('exercice') ? (int) $request->input('exercice') : null;
        if ($year !== null && ($year < 2000 || $year > 2100)) {
            $year = null;
        }
        $fournisseur = trim((string) $request->input('fournisseur', ''));

        $base = SaleOrder::query()
            ->where('client_id', $client->id)
            ->where('status', '!=', 'annule')
            ->when($year, fn ($q) => $q->whereYear('order_date', $year));

        $fournisseurs = (clone $base)
            ->whereNotNull('fournisseur')
            ->where('fournisseur', '!=', '')
            ->distinct()
            ->orderBy('fournisseur')
            ->pluck('fournisseur')
            ->values()
            ->all();
        if ($fournisseur !== '' && ! in_array($fournisseur, $fournisseurs, true)) {
            $fournisseur = '';
        }

        $models = (clone $base)
            ->with(['client', 'items', 'paymentAllocations.payment'])
            ->when($fournisseur !== '', fn ($q) => $q->where('fournisseur', $fournisseur))
            ->latest('order_date')
            ->latest('id')
            ->get();
        $orders = $models->map(fn (SaleOrder $o) => $this->formatOrder($o));

        // Cartes KPI (mêmes définitions que le relevé de compte) :
        //  - Débit  = total des bons de vente
        //  - Crédit = total encaissé (règlements au statut Payé)
        //  - Solde  = règlements en coffre (non encaissés, date d'encaissement à venir)
        // Seules les trésoreries autorisées pour ce partenaire sont prises en compte.
        // Avec un fournisseur choisi, crédit et coffre ne comptent que la part affectée à ses bons.
        $payments = ClientPayment::query()
            ->where('client_id', $client->id)
            ->when($year, fn ($q) => $q->whereYear('payment_date', $year))
            ->forPortalTreasuries($client->portalTreasuryFilter())
            ->get(['id', 'statut', 'montant', 'date_decaissement']);

        $totalDebit = round((float) $models->sum(fn (SaleOrder $o) => (float) ($o->total_ttc ?: $o->subtotal)), 2);
        $totalQte = round((float) $models->sum(function (SaleOrder $order) {
            $qty = $order->items->sum(fn ($i) => (float) $i->quantity);

            return $qty > 0 ? $qty : (float) ($order->quantity ?? 0);
        }), 3);
        if ($fournisseur === '') {
            $totalCredit = round((float) $payments->where('statut', 'Payé')->sum('montant'), 2);
            $totalCoffre = round((float) $payments->filter(fn (ClientPayment $p) => $this->isCoffre($p->statut, $p->date_decaissement))->sum('montant'), 2);
        } elseif ($models->isEmpty()) {
            $totalCredit = 0.0;
            $totalCoffre = 0.0;
        } else {
            $shares = DB::table('client_payment_allocations as a')
                ->join('client_payments as p', 'p.id', '=', 'a.client_payment_id')
                ->whereIn('a.sales_order_id', $models->pluck('id'))
                ->whereIn('p.id', $payments->pluck('id'))
                ->get(['p.statut', 'p.date_decaissement', 'a.amount']);
            $totalCredit = round((float) $shares->where('statut', 'Payé')->sum('amount'), 2);
            $totalCoffre = round((float) $shares->filter(fn ($row) => $this->isCoffre($row->statut, $row->date_decaissement))->sum('amount'), 2);
        }

        return response()->json([
            'data' => $orders,
            'meta' => [
                'count' => $orders->count(),
                'total_montant' => round($orders->sum(fn ($o) => (float) $o['montant']), 2),
                'total_solde' => round($orders->sum(fn ($o) => (float) $o['solde']), 2),
                'total_debit' => $totalDebit,
                'total_credit' => $totalCredit,
                'total_coffre' => $totalCoffre,
                'total_qte' => $totalQte,
                'exercice' => $year,
                'fournisseur' => $fournisseur !== '' ? $fournisseur : null,
                'fournisseurs' => $fournisseurs,
            ],
        ]);
    }

    public function showOrder(Request $request, SaleOrder $sales_order)
    {
        $this->partner($request, 'portal.orders');
        $this->assertOwnsOrder($request, $sales_order);

        return response()->json($this->formatOrder(
            $sales_order->load(['client', 'items', 'paymentAllocations.payment'])
        ));
    }

    public function orderPayments(Request $request, SaleOrder $sales_order)
    {
        $this->partner($request, 'portal.orders');
        $this->assertOwnsOrder($request, $sales_order);

        $sales_order->loadMissing(['paymentAllocations.payment']);

        $client = $request->user();
        $payments = $sales_order->paymentAllocations
            ->filter(fn ($a) => $a->payment && (! $client instanceof Client || $client->seesTreasury($a->payment->tresorerie)))
            ->map(function ($allocation) {
                $payment = $allocation->payment;
                $statut = $payment->statut ?: 'Inst';

                return [
                    'id' => $payment->id,
                    'allocation_id' => $allocation->id,
                    'reference' => $payment->reference,
                    'payment_date' => $payment->payment_date?->format('d/m/Y'),
                    'reglement' => $payment->reglement,
                    'numero' => $payment->numero,
                    'banque' => $payment->banque,
                    'nom_tire' => $payment->nom_tire,
                    'tresorerie' => $payment->tresorerie ? mb_strtoupper((string) $payment->tresorerie) : null,
                    'date_decaissement' => $payment->date_decaissement?->format('d/m/Y'),
                    'statut' => $statut,
                    'solded' => $this->isSolded($statut),
                    'amount' => number_format((float) $allocation->amount, 2, '.', ''),
                    'action' => $allocation->action,
                ];
            })
            ->values()
            ->all();

        return response()->json([
            'data' => $payments,
            'meta' => [
                'order_id' => $sales_order->id,
                'reference' => $sales_order->reference,
                'count' => count($payments),
                'total_affecte' => round(collect($payments)->sum(fn ($p) => (float) $p['amount']), 2),
                'solde' => number_format($sales_order->computeSolde(), 2, '.', ''),
            ],
        ]);
    }

    public function payments(Request $request)
    {
        /** @var Client $client */
        $client = $this->partner($request, 'portal.payments');
        $filter = (string) $request->input('solde', ''); // soldes | non_soldes | ''

        $payments = ClientPayment::with(['client', 'allocations.saleOrder'])
            ->where('client_id', $client->id)
            ->forPortalTreasuries($client->portalTreasuryFilter())
            ->latest('payment_date')
            ->latest('id')
            ->get()
            ->map(fn (ClientPayment $p) => $this->formatPayment($p));

        if ($filter === 'soldes') {
            $payments = $payments->filter(fn ($p) => $this->isSolded($p['statut']))->values();
        } elseif ($filter === 'non_soldes') {
            $payments = $payments->filter(fn ($p) => ! $this->isSolded($p['statut']))->values();
        }

        $all = ClientPayment::where('client_id', $client->id)
            ->forPortalTreasuries($client->portalTreasuryFilter())
            ->get(['statut', 'montant']);
        $soldesCount = $all->filter(fn ($p) => $this->isSolded($p->statut))->count();

        return response()->json([
            'data' => $payments->values()->all(),
            'meta' => [
                'count' => $payments->count(),
                'soldes' => $soldesCount,
                'non_soldes' => $all->count() - $soldesCount,
                'total_montant' => round($payments->sum(fn ($p) => (float) $p['montant']), 2),
            ],
        ]);
    }

    public function showPayment(Request $request, ClientPayment $client_payment)
    {
        $this->partner($request, 'portal.payments');
        $this->assertOwnsPayment($request, $client_payment);

        return response()->json($this->formatPayment(
            $client_payment->load(['client', 'allocations.saleOrder'])
        ));
    }

    public function balance(Request $request)
    {
        $client = $this->partner($request, 'portal.balance');
        $request->merge(['client_id' => $client->id]);
        $this->shareTreasuries($request, $client);

        return app(ClientOrderApiController::class)->balance($request);
    }

    public function releve(Request $request)
    {
        $client = $this->partner($request, 'portal.releve');
        $request->merge(['client_id' => $client->id]);
        $this->shareTreasuries($request, $client);

        return app(ClientReleveApiController::class)->index($request);
    }

    private function partner(Request $request, string $permission): Client
    {
        $client = $request->user();
        if (! $client instanceof Client || ! $client->portal_enabled || ! $client->portalAllows($permission)) {
            abort(403, 'Accès non autorisé.');
        }

        return $client;
    }

    private function shareTreasuries(Request $request, Client $client): void
    {
        $filter = $client->portalTreasuryFilter();
        if ($filter !== null) {
            $request->attributes->set('portal_tresoreries', $filter);
        }
    }

    private function assertOwnsOrder(Request $request, SaleOrder $order): void
    {
        if ((int) $order->client_id !== (int) $request->user()->id || $order->status === 'annule') {
            abort(404);
        }
    }

    private function assertOwnsPayment(Request $request, ClientPayment $payment): void
    {
        $client = $request->user();
        if ((int) $payment->client_id !== (int) $client->id) {
            abort(404);
        }
        if ($client instanceof Client && ! $client->seesTreasury($payment->tresorerie)) {
            abort(404);
        }
    }

    /** Règlement remis, pas encore encaissé, dont l'échéance est à venir. */
    private function isCoffre(?string $statut, mixed $due): bool
    {
        if ($due === null || $due === '') {
            return false;
        }
        $date = $due instanceof \DateTimeInterface ? \Illuminate\Support\Carbon::instance($due) : \Illuminate\Support\Carbon::parse($due);

        return $date->gt(now()->startOfDay()) && ! in_array($statut, ['Payé', 'Imp', 'Dévalidé'], true);
    }

    private function isSolded(?string $statut): bool
    {
        return mb_strtolower(trim((string) $statut)) === 'payé'
            || mb_strtolower(trim((string) $statut)) === 'paye';
    }

    private function formatOrder(SaleOrder $order): array
    {
        $order->loadMissing(['client', 'items', 'paymentAllocations.payment']);
        $montantPaye = $order->effectiveMontantPaye();
        $solde = $order->computeSolde();

        return [
            'id' => $order->id,
            'reference' => $order->reference,
            'order_date' => $order->order_date?->format('d/m/Y'),
            'client' => $order->client?->name,
            'fournisseur' => $order->fournisseur,
            'city' => $order->city,
            'address' => $order->address,
            'reglement' => $order->reglement,
            'echeance' => $order->echeance,
            'chauffeur' => $order->chauffeur,
            'matricule' => $order->matricule,
            'designation' => $order->designation,
            'article_ref' => $order->article_ref,
            'unit' => $order->unit,
            'quantity' => (float) $order->quantity,
            'unit_price' => number_format((float) $order->unit_price, 2, '.', ''),
            'subtotal' => number_format((float) $order->subtotal, 2, '.', ''),
            'montant' => number_format((float) $order->total_ttc, 2, '.', ''),
            'montant_paye' => number_format($montantPaye, 2, '.', ''),
            'solde' => number_format($solde, 2, '.', ''),
            'status' => $order->status,
            'items' => $order->items->map(fn ($i) => [
                'article_ref' => $i->article_ref,
                'description' => $i->description,
                'unit' => $i->unit,
                'quantity' => (float) $i->quantity,
                'unit_price' => number_format((float) $i->unit_price, 2, '.', ''),
                'total' => number_format((float) $i->total, 2, '.', ''),
            ])->values()->all(),
        ];
    }

    private function formatPayment(ClientPayment $payment): array
    {
        $payment->loadMissing(['client', 'allocations.saleOrder']);
        $statut = $payment->statut ?: 'Inst';

        return [
            'id' => $payment->id,
            'reference' => $payment->reference,
            'payment_date' => $payment->payment_date?->format('d/m/Y'),
            'client' => $payment->client_name ?: $payment->client?->name,
            'reglement' => $payment->reglement,
            'numero' => $payment->numero,
            'banque' => $payment->banque,
            'nom_tire' => $payment->nom_tire,
            'montant' => number_format((float) $payment->montant, 2, '.', ''),
            'tresorerie' => $payment->tresorerie ? mb_strtoupper((string) $payment->tresorerie) : null,
            'date_decaissement' => $payment->date_decaissement?->format('d/m/Y'),
            'remarque' => $payment->remarque,
            'statut' => $statut,
            'solded' => $this->isSolded($statut),
            'allocations' => $payment->allocations->map(fn ($a) => [
                'bon' => $a->saleOrder?->reference,
                'amount' => number_format((float) $a->amount, 2, '.', ''),
                'action' => $a->action,
            ])->values()->all(),
        ];
    }
}
