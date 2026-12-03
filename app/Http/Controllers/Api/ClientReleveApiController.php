<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ClientPayment;
use App\Models\SaleOrder;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;

class ClientReleveApiController extends Controller
{
    public function index(Request $request)
    {
        $mois = $request->mois;
        $monthFilter = is_string($mois) && preg_match('/^\d{4}-\d{2}$/', $mois);
        $exercice = $request->exercice;
        $yearFilter = is_string($exercice) && preg_match('/^\d{4}$/', $exercice) ? (int) $exercice : null;
        $dateFrom = $monthFilter ? null : $request->date_from;
        $dateTo = $monthFilter ? null : $request->date_to;
        $clientId = $request->client_id;
        $city = trim((string) $request->city);
        $tresorerie = mb_strtoupper(trim((string) $request->tresorerie));

        $orders = SaleOrder::query()
            ->with(['client', 'items'])
            ->where('status', '!=', 'annule')
            ->when($clientId, fn ($q, $id) => $q->where('client_id', $id))
            ->when($yearFilter, fn ($q) => $q->whereYear('order_date', $yearFilter))
            ->when($monthFilter, function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('order_date', $year)->whereMonth('order_date', $month);
            })
            ->when($dateFrom, fn ($q, $d) => $q->whereDate('order_date', '>=', $d))
            ->when($dateTo, fn ($q, $d) => $q->whereDate('order_date', '<=', $d))
            ->when($city !== '', fn ($q) => $q->where('city', 'like', '%'.$city.'%'))
            ->orderBy('order_date')
            ->orderBy('id')
            ->get();

        $payments = ClientPayment::query()
            ->with(['client', 'allocations.saleOrder.client'])
            ->when($clientId, fn ($q, $id) => $q->where('client_id', $id))
            ->when($yearFilter, fn ($q) => $q->whereYear('payment_date', $yearFilter))
            ->when($monthFilter, function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('payment_date', $year)->whereMonth('payment_date', $month);
            })
            ->when($dateFrom, fn ($q, $d) => $q->whereDate('payment_date', '>=', $d))
            ->when($dateTo, fn ($q, $d) => $q->whereDate('payment_date', '<=', $d))
            ->when($city !== '', function ($q) use ($city) {
                $q->where(function ($query) use ($city) {
                    $query->where('ville_chantier', 'like', '%'.$city.'%')
                        ->orWhereHas('allocations.saleOrder', fn ($oq) => $oq->where('city', 'like', '%'.$city.'%'));
                });
            })
            ->when($tresorerie !== '', fn ($q) => $q->where('tresorerie', $tresorerie))
            ->when(
                $request->attributes->has('portal_tresoreries'),
                fn ($q) => $q->forPortalTreasuries($request->attributes->get('portal_tresoreries'))
            )
            ->orderBy('payment_date')
            ->orderBy('id')
            ->get();

        $events = collect();

        foreach ($orders as $order) {
            $qty = $order->items->sum(fn ($i) => (float) $i->quantity);
            if ($qty <= 0) {
                $qty = (float) ($order->quantity ?? 0);
            }

            $amount = (float) ($order->total_ttc ?: $order->subtotal);

            $events->push([
                'sort_date' => optional($order->order_date)?->format('Y-m-d') ?? '0000-00-00',
                'sort_id' => (int) $order->id,
                'sort_type' => 0,
                'operation' => 'Vente',
                'date' => $order->order_date?->format('d/m/Y'),
                'numero_bn' => $order->reference,
                'client_livre' => $order->client?->name,
                'ville_liv' => $order->city,
                'qte' => round($qty, 3),
                'debit' => round($amount, 2),
                'credit' => 0.0,
                'type_reg' => $order->reglement,
                'numero_reg' => null,
                'nom_tire' => null,
                'date_encaiss' => null,
                'paye' => false,
                'devalide' => false,
                'impaye' => false,
                'reporte' => false,
            ]);
        }

        foreach ($payments as $payment) {
            $allocatedOrders = $payment->allocations
                ->map(fn ($a) => $a->saleOrder)
                ->filter();

            $client = $allocatedOrders
                ->map(fn ($o) => $o?->client?->name)
                ->filter()
                ->unique()
                ->implode(', ');

            if ($client === '' && $payment->client_name) {
                $client = $payment->client_name;
            }

            $ville = $allocatedOrders
                ->pluck('city')
                ->filter()
                ->unique()
                ->implode(', ');

            if ($ville === '' && $payment->ville_chantier) {
                $ville = $payment->ville_chantier;
            }

            $bons = $allocatedOrders
                ->pluck('reference')
                ->filter()
                ->unique()
                ->implode(', ');

            $statut = $payment->statut ?: 'Inst';
            $montant = round((float) $payment->montant, 2);
            $creditEffectif = PaymentSettlement::effectiveCreditAmount($montant, $statut);

            $events->push([
                'sort_date' => optional($payment->payment_date)?->format('Y-m-d') ?? '0000-00-00',
                'sort_id' => (int) $payment->id,
                'sort_type' => 1,
                'operation' => 'Rég',
                'date' => $payment->payment_date?->format('d/m/Y'),
                'numero_bn' => $bons !== '' ? $bons : $payment->reference,
                'client_livre' => $client !== '' ? $client : null,
                'ville_liv' => $ville !== '' ? $ville : null,
                'qte' => null,
                'debit' => 0.0,
                'credit' => $montant,
                'credit_effectif' => $creditEffectif,
                'type_reg' => $payment->reglement,
                'numero_reg' => $payment->numero,
                'nom_tire' => $payment->nom_tire,
                'date_encaiss' => $payment->date_decaissement?->format('d/m/Y'),
                'paye' => $statut === 'Payé',
                'devalide' => $statut === 'Dévalidé',
                'impaye' => $statut === 'Imp',
                'reporte' => $statut === 'Report',
            ]);
        }

        $sorted = $events
            ->sortBy([
                ['sort_date', 'asc'],
                ['sort_type', 'asc'],
                ['sort_id', 'asc'],
            ])
            ->values();

        $running = 0.0;
        $rows = $sorted->map(function (array $row) use (&$running) {
            $creditForSolde = (float) ($row['credit_effectif'] ?? $row['credit'] ?? 0);
            $running = round($running + $row['debit'] - $creditForSolde, 2);
            unset($row['sort_date'], $row['sort_id'], $row['sort_type'], $row['credit_effectif']);
            $row['solde'] = $running;

            return $row;
        })->all();

        // Cartes KPI : exercice seul (sans mois ni dates) → cumul depuis le début jusqu'à fin d'exercice.
        // Mois ou dates choisis → uniquement cette période (comme le tableau).
        $cumulative = $yearFilter && ! $monthFilter && ! $dateFrom && ! $dateTo;

        if ($cumulative) {
            $upTo = $yearFilter.'-12-31';

            $kpiOrders = SaleOrder::query()
                ->with('items')
                ->where('status', '!=', 'annule')
                ->when($clientId, fn ($q, $id) => $q->where('client_id', $id))
                ->whereDate('order_date', '<=', $upTo)
                ->when($city !== '', fn ($q) => $q->where('city', 'like', '%'.$city.'%'))
                ->get();

            $kpiPayments = ClientPayment::query()
                ->when($clientId, fn ($q, $id) => $q->where('client_id', $id))
                ->whereDate('payment_date', '<=', $upTo)
                ->when($city !== '', function ($q) use ($city) {
                    $q->where(function ($query) use ($city) {
                        $query->where('ville_chantier', 'like', '%'.$city.'%')
                            ->orWhereHas('allocations.saleOrder', fn ($oq) => $oq->where('city', 'like', '%'.$city.'%'));
                    });
                })
                ->when($tresorerie !== '', fn ($q) => $q->where('tresorerie', $tresorerie))
                ->when(
                    $request->attributes->has('portal_tresoreries'),
                    fn ($q) => $q->forPortalTreasuries($request->attributes->get('portal_tresoreries'))
                )
                ->get();
        } else {
            $kpiOrders = $orders;
            $kpiPayments = $payments;
        }

        $totalDebit = round((float) $kpiOrders->sum(fn ($o) => (float) ($o->total_ttc ?: $o->subtotal)), 2);
        $totalCredit = round((float) $kpiPayments->sum(function ($payment) {
            return PaymentSettlement::effectiveCreditAmount(
                (float) $payment->montant,
                $payment->statut,
            );
        }), 2);
        $totalImp = round((float) $kpiPayments->where('statut', 'Imp')->sum('montant'), 2);
        $totalDeva = round((float) $kpiPayments->where('statut', 'Dévalidé')->sum('montant'), 2);
        $totalRepo = round((float) $kpiPayments->where('statut', 'Report')->sum('montant'), 2);
        $totalEncaisse = round((float) $kpiPayments->where('statut', 'Payé')->sum('montant'), 2);
        $totalCoffre = round((float) $kpiPayments
            ->filter(function ($p) {
                $due = $p->date_decaissement;
                if (! $due) {
                    return false;
                }

                return $due->gt(now()->startOfDay()) && ! in_array($p->statut, ['Payé', 'Imp', 'Dévalidé'], true);
            })
            ->sum('montant'), 2);
        $totalQte = round((float) $kpiOrders->sum(function ($order) {
            $qty = $order->items->sum(fn ($i) => (float) $i->quantity);

            return $qty > 0 ? $qty : (float) ($order->quantity ?? 0);
        }), 3);
        $soldeKpi = round($totalDebit - $totalCredit, 2);

        return response()->json([
            'data' => $rows,
            'meta' => [
                'total_imp' => number_format($totalImp, 2, '.', ''),
                'total_deva' => number_format($totalDeva, 2, '.', ''),
                'total_repo' => number_format($totalRepo, 2, '.', ''),
                'total_debit' => number_format($totalDebit, 2, '.', ''),
                'total_credit' => number_format($totalCredit, 2, '.', ''),
                'total_encaisse' => number_format($totalEncaisse, 2, '.', ''),
                'total_coffre' => number_format($totalCoffre, 2, '.', ''),
                'solde' => number_format($soldeKpi, 2, '.', ''),
                'total_qte' => number_format($totalQte, 3, '.', ''),
                'cumul' => (bool) $cumulative,
            ],
        ]);
    }
}
