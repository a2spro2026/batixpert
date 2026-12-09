<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Charge;
use App\Models\Client;
use App\Models\ClientOrder;
use App\Models\ClientPayment;
use App\Models\PurchaseOrder;
use App\Models\SaleOrder;
use App\Models\Supplier;
use App\Models\SupplierPayment;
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
        $soldeFrns = (float) ($analysis['kpi']['reste_a_payer'] ?? 0);
        $prevSoldeFrns = (float) ($prevAnalysis['kpi']['reste_a_payer'] ?? 0);
        $soldeClt = $this->clientSoldeTotal($year, $mois);
        $prevSoldeClt = $this->clientSoldeTotal($prevYear, $prevMois);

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
        $cumulSoldeFrns = $this->supplierSoldeCumul($upTo);
        $cumulSoldeClt = $this->clientSoldeCumul($upTo);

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
        $activities = $this->activities($year, $mois);

        return response()->json([
            'data' => [
                'cards' => [
                    'achats' => $card($achats, $prevAchats, $cumulAchats),
                    'ventes' => $card($ventes, $prevVentes, $cumulVentes),
                    'solde_frns' => $card($soldeFrns, $prevSoldeFrns, $cumulSoldeFrns),
                    'solde_clt' => $card($soldeClt, $prevSoldeClt, $cumulSoldeClt),
                    'marge' => $card($marge, $prevMarge, $cumulVentes - $cumulAchats),
                    'surplus' => $card($surplusTotal, $prevSurplus),
                ],
                'monthly' => $monthly,
                'repartition' => $analysis['repartition'],
                'reglements_total' => $analysis['kpi']['reglements_ttc'],
                'solde_fournisseurs' => $this->soldeFournisseurs($year),
                'top' => $activities['top'],
                'bottom' => $activities['bottom'],
                'indicateurs' => $this->modeRates($year, $mois) + [
                    // Règlements comptabilisés (Payé + En instance + surplus) / achats de la période.
                    'taux_reglement' => (float) ($analysis['indicateurs']['taux_couverture'] ?? 0),
                    'taux_solde' => (float) ($rep['paye']['pct'] ?? 0),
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
        $request = Request::create('/', 'GET', array_filter([
            'exercice' => $year,
            'mois' => $mois,
            'skip_alertes' => 1,
        ]));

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

    /** Solde clients période = max(0, ventes − règlements clients). */
    private function clientSoldeTotal(int $year, ?string $mois): float
    {
        [$from, $to] = $this->range($year, $mois);
        $ventes = (float) SaleOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->selectRaw('SUM('.self::SALE_AMOUNT_SQL.') as total')
            ->value('total');
        $bons = (float) ClientOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->sum('total_ttc');
        $paid = (float) ClientPayment::query()
            ->whereBetween('payment_date', [$from, $to])
            ->sum('montant');

        return round(max($ventes + $bons - $paid, 0), 2);
    }

    /** Solde clients cumulé jusqu'à une date. */
    private function clientSoldeCumul(string $upTo): float
    {
        $ventes = (float) SaleOrder::query()
            ->where($this->notCancelled())
            ->whereDate('order_date', '<=', $upTo)
            ->selectRaw('SUM('.self::SALE_AMOUNT_SQL.') as total')
            ->value('total');
        $bons = (float) ClientOrder::query()
            ->where($this->notCancelled())
            ->whereDate('order_date', '<=', $upTo)
            ->sum('total_ttc');
        $paid = (float) ClientPayment::query()
            ->whereDate('payment_date', '<=', $upTo)
            ->sum('montant');

        return round(max($ventes + $bons - $paid, 0), 2);
    }

    /** Solde fournisseurs cumulé (achats − règlements hors Imp/Dévalidé/Report) jusqu'à une date. */
    private function supplierSoldeCumul(string $upTo): float
    {
        $achats = (float) PurchaseOrder::query()
            ->where($this->notCancelled())
            ->whereDate('order_date', '<=', $upTo)
            ->sum('total_ttc');
        $paid = (float) SupplierPayment::query()
            ->whereDate('payment_date', '<=', $upTo)
            ->where(function ($q) {
                $q->whereNull('statut')
                    ->orWhereNotIn('statut', PaymentSettlement::NON_SETTLING_STATUTS);
            })
            ->sum('montant');

        return round(max($achats - $paid, 0), 2);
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
     * Part de chaque mode de règlement fournisseur (Chq, Esp, Eff, Vir) dans le total des règlements
     * de la période (tous statuts confondus, même base que la répartition des statuts).
     *
     * @return array<string, float>
     */
    private function modeRates(int $year, ?string $mois): array
    {
        [$from, $to] = $this->range($year, $mois);

        $totals = DB::table('supplier_payments')
            ->whereBetween('payment_date', [$from, $to])
            ->selectRaw('reglement, SUM(montant) as total')
            ->groupBy('reglement')
            ->pluck('total', 'reglement');

        // Les modes sont saisis en codes (Chq, Esp, Eff, Vir) mais d'anciennes données
        // peuvent contenir le libellé complet (Chèque, Espèces, Effet, Virement).
        $byMode = ['cheque' => 0.0, 'especes' => 0.0, 'effet' => 0.0, 'virement' => 0.0];
        $base = 0.0;
        foreach ($totals as $mode => $total) {
            $base += (float) $total;
            $key = match (true) {
                str_starts_with(mb_strtolower((string) $mode), 'ch') => 'cheque',
                str_starts_with(mb_strtolower((string) $mode), 'esp') => 'especes',
                str_starts_with(mb_strtolower((string) $mode), 'eff') => 'effet',
                str_starts_with(mb_strtolower((string) $mode), 'vir') => 'virement',
                default => null,
            };
            if ($key) {
                $byMode[$key] += (float) $total;
            }
        }
        $rate = fn (string $key): float => $base > 0.009 ? round($byMode[$key] / $base * 100, 1) : 0.0;

        return [
            'taux_cheque' => $rate('cheque'),
            'taux_especes' => $rate('especes'),
            'taux_effet' => $rate('effet'),
            'taux_virement' => $rate('virement'),
        ];
    }

    /**
     * Activités de la période : article le plus vendu (quantité), fournisseur et client les plus actifs
     * (montant), et les moins actifs parmi ceux qui ont eu de l'activité sur la période.
     * Le « moins actif » n'est renseigné que s'il y a au moins deux acteurs à comparer.
     *
     * @return array{top: array<string, array<string, mixed>|null>, bottom: array<string, array<string, mixed>|null>}
     */
    private function activities(int $year, ?string $mois): array
    {
        [$from, $to] = $this->range($year, $mois);

        $suppliers = PurchaseOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->whereNotNull('supplier_id')
            ->selectRaw('supplier_id, COUNT(*) as commandes, SUM(total_ttc) as total')
            ->groupBy('supplier_id')
            ->get()
            ->sortByDesc(fn ($r) => (float) $r->total)
            ->values();

        $clients = SaleOrder::query()
            ->where($this->notCancelled())
            ->whereBetween('order_date', [$from, $to])
            ->whereNotNull('client_id')
            ->selectRaw('client_id, COUNT(*) as commandes, SUM('.self::SALE_AMOUNT_SQL.') as total')
            ->groupBy('client_id')
            ->get()
            ->sortByDesc(fn ($r) => (float) $r->total)
            ->values();

        $supplierRow = fn ($r) => $r ? [
            'name' => Supplier::query()->whereKey($r->supplier_id)->value('name') ?? '—',
            'commandes' => (int) $r->commandes,
            'montant' => round((float) $r->total, 2),
        ] : null;
        $clientRow = fn ($r) => $r ? [
            'name' => Client::query()->whereKey($r->client_id)->value('name') ?? '—',
            'commandes' => (int) $r->commandes,
            'montant' => round((float) $r->total, 2),
        ] : null;

        $articles = $this->articlesSold($from, $to);

        return [
            'top' => [
                'article' => $articles[0] ?? null,
                'fournisseur' => $supplierRow($suppliers->first()),
                'client' => $clientRow($clients->first()),
            ],
            'bottom' => [
                'article' => count($articles) > 1 ? $articles[count($articles) - 1] : null,
                'fournisseur' => $suppliers->count() > 1 ? $supplierRow($suppliers->last()) : null,
                'client' => $clients->count() > 1 ? $clientRow($clients->last()) : null,
            ],
        ];
    }

    /**
     * Articles vendus sur la période, du plus vendu au moins vendu (quantité).
     *
     * @return array<int, array<string, mixed>>
     */
    private function articlesSold(string $from, string $to): array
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

        $agg = array_values($agg);
        usort($agg, fn ($a, $b) => $b['qty'] <=> $a['qty']);

        return array_map(fn (array $a) => [
            'name' => $a['name'],
            'qty' => round($a['qty'], 3),
            'unit' => $a['unit'],
            'montant' => round($a['montant'], 2),
        ], $agg);
    }
}
