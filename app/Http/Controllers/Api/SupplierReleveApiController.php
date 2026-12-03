<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\PurchaseOrder;
use App\Models\SupplierPayment;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;

class SupplierReleveApiController extends Controller
{
    public function clients(Request $request)
    {
        $supplierId = $request->supplier_id;

        $counts = PurchaseOrder::query()
            ->where('status', '!=', 'annule')
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->whereNotNull('client_livre')
            ->where('client_livre', '!=', '')
            ->selectRaw('client_livre, COUNT(*) as c')
            ->groupBy('client_livre')
            ->pluck('c', 'client_livre');

        $names = $counts->keys()->all();

        $byName = Client::query()
            ->whereIn('name', $names)
            ->get()
            ->keyBy(fn (Client $client) => mb_strtolower(trim($client->name)));

        $byNorm = Client::query()
            ->get(['id', 'name'])
            ->keyBy(fn (Client $client) => $this->normalizeClientLivreKey($client->name));

        // Variantes « STE TECHNO CIM » / « STE TECHNOCIM » → une seule entrée (sans toucher aux bons).
        $data = collect($names)
            ->groupBy(fn (string $name) => $this->normalizeClientLivreKey($name))
            ->map(function ($variants) use ($counts, $byName, $byNorm) {
                $variants = $variants->values();
                $preferred = $variants
                    ->sortByDesc(function (string $name) use ($counts, $byName) {
                        $exactClient = $byName->has(mb_strtolower(trim($name))) ? 1_000_000 : 0;
                        $spaces = substr_count($name, ' ');
                        $usage = (int) ($counts[$name] ?? 0);

                        return $exactClient + ($spaces * 1_000) + $usage;
                    })
                    ->first();

                $client = $byName->get(mb_strtolower(trim($preferred)))
                    ?? $byNorm->get($this->normalizeClientLivreKey($preferred));

                return [
                    'id' => $client?->id,
                    'name' => $preferred,
                ];
            })
            ->sortBy(fn (array $row) => mb_strtolower($row['name']), SORT_NATURAL)
            ->values()
            ->all();

        return response()->json(['data' => $data]);
    }

    public function index(Request $request)
    {
        $mois = $request->mois;
        $monthFilter = is_string($mois) && preg_match('/^\d{4}-\d{2}$/', $mois);
        $exercice = $request->exercice;
        $yearFilter = is_string($exercice) && preg_match('/^\d{4}$/', $exercice) ? (int) $exercice : null;
        $dateFrom = $monthFilter ? null : $request->date_from;
        $dateTo = $monthFilter ? null : $request->date_to;
        $supplierId = $request->supplier_id;
        $clientLivres = $this->resolveClientLivres($request);

        $clientKeys = collect($clientLivres)
            ->map(fn (string $name) => $this->normalizeClientLivreKey($name))
            ->filter()
            ->unique()
            ->values()
            ->all();

        $orders = PurchaseOrder::query()
            ->with(['supplier', 'items'])
            ->where('status', '!=', 'annule')
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->when($yearFilter, fn ($q) => $q->whereYear('order_date', $yearFilter))
            ->when($monthFilter, function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('order_date', $year)->whereMonth('order_date', $month);
            })
            ->when($dateFrom, fn ($q, $d) => $q->whereDate('order_date', '>=', $d))
            ->when($dateTo, fn ($q, $d) => $q->whereDate('order_date', '<=', $d))
            ->when(count($clientKeys) > 0, fn ($q) => $this->constrainClientLivre($q, $clientLivres, $clientKeys))
            ->orderBy('order_date')
            ->orderBy('id')
            ->get();

        $payments = SupplierPayment::query()
            ->with(['supplier', 'allocations.purchaseOrder'])
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->when($yearFilter, fn ($q) => $q->whereYear('payment_date', $yearFilter))
            ->when($monthFilter, function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('payment_date', $year)->whereMonth('payment_date', $month);
            })
            ->when($dateFrom, fn ($q, $d) => $q->whereDate('payment_date', '>=', $d))
            ->when($dateTo, fn ($q, $d) => $q->whereDate('payment_date', '<=', $d))
            ->when(count($clientKeys) > 0, function ($q) use ($clientLivres, $clientKeys) {
                $q->whereHas('allocations.purchaseOrder', function ($oq) use ($clientLivres, $clientKeys) {
                    $this->constrainClientLivre($oq, $clientLivres, $clientKeys);
                });
            })
            ->orderBy('payment_date')
            ->orderBy('id')
            ->get();

        $events = collect();

        foreach ($orders as $order) {
            $qty = $order->items->sum(fn ($i) => (float) $i->quantity);
            if ($qty <= 0) {
                $qty = (float) ($order->quantity ?? 0);
            }

            $events->push([
                'sort_date' => optional($order->order_date)?->format('Y-m-d') ?? '0000-00-00',
                'sort_id' => (int) $order->id,
                'sort_type' => 0,
                'operation' => 'Achat',
                'date' => $order->order_date?->format('d/m/Y'),
                'numero_bn' => $order->reference,
                'client_livre' => $order->client_livre,
                'ville_liv' => $order->city,
                'qte' => round($qty, 3),
                'debit' => round((float) $order->total_ttc, 2),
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
                ->map(fn ($a) => $a->purchaseOrder)
                ->filter();

            if (count($clientKeys) > 0) {
                $allocatedOrders = $allocatedOrders->filter(
                    fn ($order) => in_array($this->normalizeClientLivreKey((string) ($order->client_livre ?? '')), $clientKeys, true)
                );
                if ($allocatedOrders->isEmpty()) {
                    continue;
                }
            }

            $client = $allocatedOrders
                ->pluck('client_livre')
                ->filter()
                ->unique()
                ->implode(', ');

            $ville = $allocatedOrders
                ->pluck('city')
                ->filter()
                ->unique()
                ->implode(', ');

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

            $kpiOrders = PurchaseOrder::query()
                ->with('items')
                ->where('status', '!=', 'annule')
                ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
                ->whereDate('order_date', '<=', $upTo)
                ->when(count($clientKeys) > 0, fn ($q) => $this->constrainClientLivre($q, $clientLivres, $clientKeys))
                ->get();

            $kpiPayments = SupplierPayment::query()
                ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
                ->whereDate('payment_date', '<=', $upTo)
                ->when(count($clientKeys) > 0, function ($q) use ($clientLivres, $clientKeys) {
                    $q->whereHas('allocations.purchaseOrder', function ($oq) use ($clientLivres, $clientKeys) {
                        $this->constrainClientLivre($oq, $clientLivres, $clientKeys);
                    });
                })
                ->get();
        } else {
            $kpiOrders = $orders;
            $kpiPayments = $payments;
        }

        $kpi = $this->kpiTotals($kpiOrders, $kpiPayments);

        return response()->json([
            'data' => $rows,
            'meta' => [
                'total_imp' => number_format($kpi['imp'], 2, '.', ''),
                'total_deva' => number_format($kpi['deva'], 2, '.', ''),
                'total_repo' => number_format($kpi['repo'], 2, '.', ''),
                'total_debit' => number_format($kpi['debit'], 2, '.', ''),
                'total_credit' => number_format($kpi['credit'], 2, '.', ''),
                'total_encaisse' => number_format($kpi['encaisse'], 2, '.', ''),
                'total_coffre' => number_format($kpi['coffre'], 2, '.', ''),
                'solde' => number_format($kpi['solde'], 2, '.', ''),
                'total_qte' => number_format($kpi['qte'], 3, '.', ''),
                'cumul' => (bool) $cumulative,
            ],
        ]);
    }

    /**
     * @param  \Illuminate\Support\Collection<int, PurchaseOrder>  $orders
     * @param  \Illuminate\Support\Collection<int, SupplierPayment>  $payments
     * @return array<string, float>
     */
    private function kpiTotals($orders, $payments): array
    {
        $totalDebit = round((float) $orders->sum('total_ttc'), 2);
        $totalCredit = round((float) $payments->sum(function ($payment) {
            return PaymentSettlement::effectiveCreditAmount(
                (float) $payment->montant,
                $payment->statut,
            );
        }), 2);

        $totalQte = round((float) $orders->sum(function ($order) {
            $qty = $order->items->sum(fn ($i) => (float) $i->quantity);

            return $qty > 0 ? $qty : (float) ($order->quantity ?? 0);
        }), 3);

        return [
            'imp' => round((float) $payments->where('statut', 'Imp')->sum('montant'), 2),
            'deva' => round((float) $payments->where('statut', 'Dévalidé')->sum('montant'), 2),
            'repo' => round((float) $payments->where('statut', 'Report')->sum('montant'), 2),
            'debit' => $totalDebit,
            'credit' => $totalCredit,
            'encaisse' => round((float) $payments->where('statut', 'Payé')->sum('montant'), 2),
            'coffre' => round((float) $payments
                ->filter(function ($p) {
                    $due = $p->date_decaissement;
                    if (! $due) {
                        return false;
                    }

                    return $due->gt(now()->startOfDay()) && ! in_array($p->statut, ['Payé', 'Imp', 'Dévalidé'], true);
                })
                ->sum('montant'), 2),
            'solde' => round($totalDebit - $totalCredit, 2),
            'qte' => $totalQte,
        ];
    }

    /** @return list<string> */
    private function resolveClientLivres(Request $request): array
    {
        $selected = [];

        $raw = $request->input('client_livres', $request->input('client_livre'));
        if (is_array($raw)) {
            $selected = collect($raw)
                ->map(fn ($v) => trim((string) $v))
                ->filter()
                ->values()
                ->all();
        } elseif ($raw !== null && $raw !== '') {
            $single = trim((string) $raw);
            $selected = str_contains($single, ',')
                ? collect(explode(',', $single))
                    ->map(fn ($v) => trim($v))
                    ->filter()
                    ->values()
                    ->all()
                : [$single];
        }

        if ($request->filled('client_id')) {
            $client = Client::query()->find($request->input('client_id'));
            if ($client?->name) {
                $selected[] = $client->name;
            }
        }

        $selected = collect($selected)->filter()->unique()->values()->all();

        return $this->expandClientLivreVariants($selected);
    }

    /**
     * Clé de comparaison : ignore espaces / casse (TECHNO CIM ≡ TECHNOCIM).
     */
    private function normalizeClientLivreKey(string $name): string
    {
        $name = mb_strtolower(trim($name));

        return preg_replace('/\s+/u', '', $name) ?? $name;
    }

    /**
     * @param  \Illuminate\Database\Eloquent\Builder|\Illuminate\Database\Query\Builder  $query
     * @param  list<string>  $clientLivres
     * @param  list<string>  $clientKeys
     */
    private function constrainClientLivre($query, array $clientLivres, array $clientKeys): void
    {
        $query->where(function ($q) use ($clientLivres, $clientKeys) {
            if ($clientLivres !== []) {
                $q->whereIn('client_livre', $clientLivres);
            }
            foreach ($clientKeys as $key) {
                $q->orWhereRaw(
                    "REPLACE(LOWER(TRIM(COALESCE(client_livre, ''))), ' ', '') = ?",
                    [$key]
                );
            }
        });
    }

    /**
     * Étend la sélection aux variantes orthographiques présentes en base,
     * pour que le filtre remonte tous les bons sans fusion destructive.
     *
     * @param  list<string>  $selected
     * @return list<string>
     */
    private function expandClientLivreVariants(array $selected): array
    {
        if ($selected === []) {
            return [];
        }

        $keys = collect($selected)
            ->map(fn (string $name) => $this->normalizeClientLivreKey($name))
            ->filter()
            ->unique()
            ->values()
            ->all();

        $all = PurchaseOrder::query()
            ->whereNotNull('client_livre')
            ->where('client_livre', '!=', '')
            ->distinct()
            ->pluck('client_livre');

        $expanded = $all
            ->filter(fn (string $name) => in_array($this->normalizeClientLivreKey($name), $keys, true))
            ->merge($selected)
            ->unique()
            ->values()
            ->all();

        return $expanded;
    }
}
