<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Charge;
use App\Models\Client;
use App\Models\PurchaseOrder;
use App\Models\SaleOrder;
use App\Models\Supplier;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Tableau de bord « Analyse annuelle » (exercice + mois optionnel).
 *
 * Les montants fournisseurs (répartition des règlements, surplus, reste à payer) viennent
 * de SupplierAnalysisApiController pour garantir les mêmes chiffres que la page d'analyse.
 *
 * Définitions :
 *  - Achats / Ventes : bons d'achat / de vente non annulés, TTC, par date de bon.
 *  - Marge brute = Ventes − Achats.
 *  - Résultat net = Ventes − Achats − Charges.
 *  - Surplus = part des règlements Inst/Payé non affectée à un bon.
 */
class DashboardAnnualApiController extends Controller
{
    private const MONTH_LABELS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];

    /** Même règle que le relevé client : TTC du bon, à défaut son sous-total. */
    private const SALE_AMOUNT_SQL = 'IF(total_ttc <> 0, total_ttc, COALESCE(subtotal, 0))';

    public function index(Request $request)
    {
        $year = (int) $request->input('exercice', now()->year);
        if ($year < 2000 || $year > 2100) {
            $year = (int) now()->year;
        }
        $mois = (string) $request->input('mois', '');
        $mois = (preg_match('/^\d{4}-\d{2}$/', $mois) && str_starts_with($mois, $year.'-')) ? $mois : null;
        $monthNo = $mois ? (int) substr($mois, 5, 2) : null;

        $analysis = $this->analysis($year, $mois);
        $prevYear = $year - 1;
        $prevMois = $mois ? $prevYear.substr($mois, 4) : null;
        $prevAnalysis = $this->analysis($prevYear, $prevMois);

        $salesByMonth = $this->salesByMonth($year);
        $monthly = [];
        foreach ($analysis['monthly'] as $m) {
            $no = (int) $m['month'];
            $monthly[] = [
                'month' => $no,
                'label' => self::MONTH_LABELS[$no - 1],
                'achats' => round((float) $m['commandes'], 2),
                'ventes' => round((float) ($salesByMonth[$no] ?? 0), 2),
                'surplus' => round((float) $m['surplus'], 2),
                'paye' => $m['paye'], 'inst' => $m['inst'], 'report' => $m['report'], 'imp' => $m['imp'], 'deva' => $m['deva'],
            ];
        }

        $achats = $monthNo ? $monthly[$monthNo - 1]['achats'] : round(array_sum(array_column($monthly, 'achats')), 2);
        $ventes = $monthNo ? $monthly[$monthNo - 1]['ventes'] : round(array_sum(array_column($monthly, 'ventes')), 2);
        $marge = round($ventes - $achats, 2);
        $charges = $this->chargesTotal($year, $mois);
        $resultat = round($marge - $charges, 2);
        $surplusTotal = (float) $analysis['surplus']['total'];

        $prevAchats = (float) $prevAnalysis['kpi']['commandes_ttc'];
        $prevVentes = $this->salesTotal($prevYear, $prevMois);
        $prevMarge = $prevVentes - $prevAchats;
        $prevSurplus = (float) $prevAnalysis['surplus']['total'];

        $delta = fn (float $now, float $before): ?float => abs($before) > 0.009
            ? round(($now - $before) / abs($before) * 100, 1)
            : null;
        // Cumul depuis le début (comme les cartes du relevé en mode exercice) :
        // jusqu'à fin d'exercice, ou jusqu'à fin du mois choisi.
        $upTo = $mois
            ? Carbon::createFromFormat('Y-m-d', $mois.'-01')->endOfMonth()->toDateString()
            : $year.'-12-31';
        $cumulAchats = $this->purchasesCumul($upTo);
        $cumulVentes = $this->salesCumul($upTo);

        $card = fn (float $now, float $before, ?float $cumul = null): array => [
            'value' => round($now, 2),
            'prev' => round($before, 2),
            'delta_pct' => $delta($now, $before),
            'cumul' => $cumul === null ? null : round($cumul, 2),
        ];

        $rep = collect($analysis['repartition'])->keyBy('key');
        $pct = fn (float $part, float $base): float => abs($base) > 0.009 ? round($part / $base * 100, 1) : 0.0;
        $surplusRecu = (float) $analysis['surplus']['recu'];
        $venteGrowth = $delta($ventes, $prevVentes);

        $performant = $marge > 0 && ($venteGrowth === null || $venteGrowth >= 0);

        return response()->json([
            'data' => [
                'cards' => [
                    'achats' => $card($achats, $prevAchats, $cumulAchats),
                    'ventes' => $card($ventes, $prevVentes, $cumulVentes),
                    'marge' => $card($marge, $prevMarge, $cumulVentes - $cumulAchats),
                    'surplus' => $card($surplusTotal, $prevSurplus),
                ],
                'monthly' => $monthly,
                'repartition' => $analysis['repartition'],
                'reglements_total' => $analysis['kpi']['reglements_ttc'],
                'solde_fournisseurs' => $this->soldeFournisseurs($year),
                'top' => $this->top($year, $mois),
                'indicateurs' => [
                    'taux_reglement' => (float) ($rep['paye']['pct'] ?? 0),
                    'taux_impaye' => (float) ($rep['imp']['pct'] ?? 0),
                    'taux_report' => (float) ($rep['report']['pct'] ?? 0),
                    'taux_deva' => (float) ($rep['deva']['pct'] ?? 0),
                    'taux_charges' => $pct($charges, $ventes),
                    'taux_marge' => $pct($marge, $ventes),
                    'resultat_net' => $resultat,
                    'taux_reliquat' => (float) ($rep['surplus']['pct'] ?? 0),
                ],
                'reliquat' => [
                    'total' => round($surplusTotal, 2),
                    'recu' => round($surplusRecu, 2),
                    'reste' => round(max($surplusTotal - $surplusRecu, 0), 2),
                    'credit' => (float) $analysis['surplus']['credit'],
                    'attendu' => (float) $analysis['surplus']['attendu'],
                ],
                'resume' => [
                    'ventes' => $ventes,
                    'achats' => $achats,
                    'marge' => $marge,
                    'charges' => round($charges, 2),
                    'resultat' => $resultat,
                    'surplus' => round($surplusTotal, 2),
                    'recu' => round($surplusRecu, 2),
                    'reste_a_recuperer' => round(max($surplusTotal - $surplusRecu, 0), 2),
                    'reste_a_payer' => (float) $analysis['kpi']['reste_a_payer'],
                    'croissance_ventes' => $venteGrowth,
                    'performant' => $performant,
                ],
            ],
            'meta' => [
                'exercice' => $year,
                'mois' => $mois,
                'exercice_precedent' => $prevYear,
                'has_prev' => $prevAchats > 0.009 || $prevVentes > 0.009,
            ],
        ]);
    }

    /** @return array<string, mixed> */
    private function analysis(int $year, ?string $mois): array
    {
        $request = Request::create('/', 'GET', array_filter(['exercice' => $year, 'mois' => $mois]));

        return app(SupplierAnalysisApiController::class)->index($request)->getData(true)['data'];
    }

    private function notCancelled(): \Closure
    {
        return fn ($q) => $q->whereNull('status')->orWhere('status', '!=', 'annule');
    }

    /** @return array<int, float> */
    private function salesByMonth(int $year): array
    {
        return SaleOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$year.'-01-01', $year.'-12-31'])
            ->selectRaw('MONTH(order_date) as m, SUM('.self::SALE_AMOUNT_SQL.') as total')
            ->groupBy('m')
            ->pluck('total', 'm')
            ->map(fn ($v) => (float) $v)
            ->all();
    }

    private function salesTotal(int $year, ?string $mois): float
    {
        [$from, $to] = $this->range($year, $mois);

        return (float) SaleOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->selectRaw('SUM('.self::SALE_AMOUNT_SQL.') as total')
            ->value('total');
    }

    /** Achats TTC depuis le début jusqu'à la date donnée (incluse). */
    private function purchasesCumul(string $upTo): float
    {
        return (float) PurchaseOrder::query()
            ->where($this->notCancelled())
            ->whereDate('order_date', '<=', $upTo)
            ->sum('total_ttc');
    }

    /** Ventes TTC depuis le début jusqu'à la date donnée (incluse). */
    private function salesCumul(string $upTo): float
    {
        return (float) SaleOrder::query()
            ->where($this->notCancelled())
            ->whereDate('order_date', '<=', $upTo)
            ->selectRaw('SUM('.self::SALE_AMOUNT_SQL.') as total')
            ->value('total');
    }

    private function chargesTotal(int $year, ?string $mois): float
    {
        [$from, $to] = $this->range($year, $mois);

        return (float) Charge::query()->whereBetween('charge_date', [$from, $to])->sum('montant');
    }

    /** @return array{0: string, 1: string} */
    private function range(int $year, ?string $mois): array
    {
        if ($mois) {
            $d = Carbon::createFromFormat('Y-m-d', $mois.'-01');

            return [$d->toDateString(), $d->copy()->endOfMonth()->toDateString()];
        }

        return [$year.'-01-01', $year.'-12-31'];
    }

    /**
     * Évolution mensuelle du reste à payer (cumulé, solde d'ouverture inclus)
     * pour les 3 fournisseurs les plus actifs de l'exercice.
     * Reste à payer = commandes − règlements Inst/Payé (surplus compris), comme la Balance.
     *
     * @return array{labels: array<int, string>, series: array<int, array<string, mixed>>}
     */
    private function soldeFournisseurs(int $year): array
    {
        $labels = self::MONTH_LABELS;

        $top = PurchaseOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$year.'-01-01', $year.'-12-31'])
            ->whereNotNull('supplier_id')
            ->selectRaw('supplier_id, SUM(total_ttc) as total')
            ->groupBy('supplier_id')
            ->orderByDesc('total')
            ->limit(3)
            ->pluck('supplier_id')
            ->all();

        if (! $top) {
            return ['labels' => $labels, 'series' => []];
        }

        $names = Supplier::query()->whereIn('id', $top)->pluck('name', 'id');

        $ordersBefore = PurchaseOrder::query()
            ->where($this->notCancelled())
            ->whereIn('supplier_id', $top)
            ->where('order_date', '<', $year.'-01-01')
            ->selectRaw('supplier_id, SUM(total_ttc) as total')
            ->groupBy('supplier_id')->pluck('total', 'supplier_id');

        $ordersMonthly = PurchaseOrder::query()
            ->where($this->notCancelled())
            ->whereIn('supplier_id', $top)
            ->whereBetween('order_date', [$year.'-01-01', $year.'-12-31'])
            ->selectRaw('supplier_id, MONTH(order_date) as m, SUM(total_ttc) as total')
            ->groupBy('supplier_id', 'm')->get();

        $counting = fn ($q) => $q->where(fn ($w) => $w->whereNull('statut')
            ->orWhereNotIn('statut', PaymentSettlement::NON_SETTLING_STATUTS));

        $paysBefore = DB::table('supplier_payments')
            ->whereIn('supplier_id', $top)
            ->where($counting)
            ->where('payment_date', '<', $year.'-01-01')
            ->selectRaw('supplier_id, SUM(montant) as total')
            ->groupBy('supplier_id')->pluck('total', 'supplier_id');

        $paysMonthly = DB::table('supplier_payments')
            ->whereIn('supplier_id', $top)
            ->where($counting)
            ->whereBetween('payment_date', [$year.'-01-01', $year.'-12-31'])
            ->selectRaw('supplier_id, MONTH(payment_date) as m, SUM(montant) as total')
            ->groupBy('supplier_id', 'm')->get();

        $lastMonth = $year < (int) now()->year ? 12 : ($year === (int) now()->year ? (int) now()->month : 0);

        $series = [];
        foreach ($top as $supplierId) {
            $running = (float) ($ordersBefore[$supplierId] ?? 0) - (float) ($paysBefore[$supplierId] ?? 0);
            $data = [];
            for ($m = 1; $m <= 12; $m++) {
                $running += (float) ($ordersMonthly->first(fn ($r) => (int) $r->supplier_id === (int) $supplierId && (int) $r->m === $m)?->total ?? 0);
                $running -= (float) ($paysMonthly->first(fn ($r) => (int) $r->supplier_id === (int) $supplierId && (int) $r->m === $m)?->total ?? 0);
                $data[] = $m <= $lastMonth ? round($running, 2) : null;
            }
            $series[] = [
                'supplier_id' => (int) $supplierId,
                'name' => $names[$supplierId] ?? '—',
                'data' => $data,
            ];
        }

        return ['labels' => $labels, 'series' => $series];
    }

    /**
     * Top 3 de la période : article le plus vendu (quantité), fournisseur et client les plus actifs.
     *
     * @return array<string, array<string, mixed>|null>
     */
    private function top(int $year, ?string $mois): array
    {
        [$from, $to] = $this->range($year, $mois);

        $supplier = PurchaseOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->whereNotNull('supplier_id')
            ->selectRaw('supplier_id, COUNT(*) as commandes, SUM(total_ttc) as total')
            ->groupBy('supplier_id')
            ->orderByDesc('total')
            ->first();

        $client = SaleOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->whereNotNull('client_id')
            ->selectRaw('client_id, COUNT(*) as commandes, SUM('.self::SALE_AMOUNT_SQL.') as total')
            ->groupBy('client_id')
            ->orderByDesc('total')
            ->first();

        return [
            'article' => $this->topArticle($from, $to),
            'fournisseur' => $supplier ? [
                'name' => Supplier::query()->whereKey($supplier->supplier_id)->value('name') ?? '—',
                'commandes' => (int) $supplier->commandes,
                'montant' => round((float) $supplier->total, 2),
            ] : null,
            'client' => $client ? [
                'name' => Client::query()->whereKey($client->client_id)->value('name') ?? '—',
                'commandes' => (int) $client->commandes,
                'montant' => round((float) $client->total, 2),
            ] : null,
        ];
    }

    /** @return array<string, mixed>|null */
    private function topArticle(string $from, string $to): ?array
    {
        $orders = SaleOrder::query()
            ->with(['items:id,sales_order_id,product_id,description,unit,quantity,tva_rate,total', 'items.product:id,name'])
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->get(['id', 'designation', 'article_ref', 'unit', 'quantity', 'total_ttc']);

        $agg = [];
        $add = function (string $name, float $qty, ?string $unit, float $montant) use (&$agg): void {
            $name = trim($name);
            if ($name === '' || $qty <= 0) {
                return;
            }
            $key = mb_strtolower($name);
            $agg[$key] ??= ['name' => $name, 'qty' => 0.0, 'unit' => $unit, 'montant' => 0.0];
            $agg[$key]['qty'] += $qty;
            $agg[$key]['montant'] += $montant;
        };

        foreach ($orders as $order) {
            if ($order->items->isNotEmpty()) {
                foreach ($order->items as $item) {
                    $add(
                        (string) ($item->product?->name ?: $item->description),
                        (float) $item->quantity,
                        $item->unit,
                        (float) $item->total * (1 + ((float) $item->tva_rate) / 100),
                    );
                }
            } else {
                $add((string) $order->designation, (float) $order->quantity, $order->unit, (float) $order->total_ttc);
            }
        }

        if (! $agg) {
            return null;
        }

        usort($agg, fn ($a, $b) => $b['qty'] <=> $a['qty']);
        $best = $agg[0];

        return [
            'name' => $best['name'],
            'qty' => round($best['qty'], 3),
            'unit' => $best['unit'],
            'montant' => round($best['montant'], 2),
        ];
    }
}
