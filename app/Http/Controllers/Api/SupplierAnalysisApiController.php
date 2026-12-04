<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use App\Models\SupplierSurplusRefund;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Analyse financière fournisseurs.
 *
 * Règles de calcul (alignées sur Balance / Relevé / État reliquat) :
 *  - Commandes : bons d'achat non annulés, par date de bon.
 *  - Règlements : par date de règlement, ventilés selon le statut du règlement
 *    (Payé, Inst, Report, Imp, Dévalidé).
 *  - Surplus : part d'un règlement (Inst / Payé) qui dépasse les montants affectés aux bons.
 *    Il est retiré du statut d'origine pour que la somme des catégories = total des règlements.
 *  - Net (HT) : prorata de chaque affectation selon total_ht / total_ttc du bon concerné.
 *    Le surplus n'a pas de bon : il reste en TTC uniquement.
 */
class SupplierAnalysisApiController extends Controller
{
    private const BUCKETS = ['paye', 'inst', 'report', 'imp', 'deva'];

    private const MONTH_LABELS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];

    public function index(Request $request)
    {
        $year = $this->year($request);
        $mois = $this->mois($request, $year);
        $supplierId = $request->filled('supplier_id') ? (int) $request->supplier_id : null;

        $from = Carbon::create($year, 1, 1)->startOfDay();
        $to = Carbon::create($year, 12, 31)->endOfDay();

        $inPeriod = function (Carbon $date) use ($mois): bool {
            return $mois === null || $date->format('Y-m') === $mois;
        };

        $orders = PurchaseOrder::query()
            ->where(fn ($q) => $q->whereNull('status')->orWhere('status', '!=', 'annule'))
            ->whereBetween('order_date', [$from->toDateString(), $to->toDateString()])
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->get(['supplier_id', 'order_date', 'total_ht', 'total_ttc']);

        $payments = $this->paymentFacts($from, $to, $supplierId);

        $surplusIds = $payments
            ->filter(fn (array $p) => PaymentSettlement::paymentStatutCountsAsPaid($p['statut'])
                && ($p['montant'] - $p['alloc']) > 0.009)
            ->pluck('id')
            ->all();
        $refunds = $surplusIds
            ? SupplierSurplusRefund::query()->whereIn('supplier_payment_id', $surplusIds)->get()->keyBy('supplier_payment_id')
            : collect();

        $supplierNames = Supplier::query()->pluck('name', 'id');

        $months = [];
        for ($m = 1; $m <= 12; $m++) {
            $months[$m] = $this->blankMonth($m);
        }

        $suppliers = [];
        $totals = $this->blankTotals();
        $hasTva = false;

        foreach ($orders as $order) {
            $date = Carbon::parse($order->order_date);
            $ttc = round((float) $order->total_ttc, 2);
            $ht = round((float) $order->total_ht, 2);
            $months[$date->month]['commandes'] += $ttc;

            if (! $inPeriod($date)) {
                continue;
            }
            if (abs($ttc - $ht) > 0.009) {
                $hasTva = true;
            }

            $row = &$this->supplierRow($suppliers, (int) $order->supplier_id, $supplierNames);
            $row['commandes_ttc'] += $ttc;
            $row['commandes_ht'] += $ht;
            unset($row);

            $totals['commandes_ttc'] += $ttc;
            $totals['commandes_ht'] += $ht;
        }

        foreach ($payments as $p) {
            $date = Carbon::parse($p['date']);
            $bucket = $this->bucketFor($p['statut']);
            $counts = PaymentSettlement::paymentStatutCountsAsPaid($p['statut']);
            $montant = $p['montant'];
            $alloc = $p['alloc'];
            $ratio = $alloc > 0.009 ? ($p['alloc_net'] / $alloc) : 1.0;

            if ($counts) {
                $affecte = min($alloc, $montant);
                $surplus = max($montant - $alloc, 0.0);
            } else {
                $affecte = $montant;
                $surplus = 0.0;
            }
            if ($surplus <= 0.009) {
                $surplus = 0.0;
            }

            $months[$date->month][$bucket] += $affecte;
            $months[$date->month]['surplus'] += $surplus;

            if (! $inPeriod($date)) {
                continue;
            }

            $row = &$this->supplierRow($suppliers, (int) $p['supplier_id'], $supplierNames);
            $row[$bucket] += $affecte;
            $row['net_'.$bucket] += $affecte * $ratio;
            $totals[$bucket] += $affecte;
            $totals['net_'.$bucket] += $affecte * $ratio;

            if ($surplus > 0) {
                $refund = $refunds->get($p['id']);
                $demande = min(round((float) ($refund?->montant_attendu ?? 0), 2), $surplus);
                $recu = min(round((float) ($refund?->montant_recu ?? 0), 2), $demande);

                $row['surplus'] += $surplus;
                $row['recu'] += $recu;
                $row['attendu'] += ($demande - $recu);
                $row['credit'] += ($surplus - $demande);

                $totals['surplus'] += $surplus;
                $totals['recu'] += $recu;
                $totals['attendu'] += ($demande - $recu);
                $totals['credit'] += ($surplus - $demande);
            }
            unset($row);
        }

        $reglementsTotal = 0.0;
        foreach (self::BUCKETS as $b) {
            $reglementsTotal += $totals[$b];
        }
        $reglementsTotal += $totals['surplus'];

        $reglementsNet = 0.0;
        foreach (self::BUCKETS as $b) {
            $reglementsNet += $totals['net_'.$b];
        }

        $rows = collect($suppliers)
            ->map(fn (array $r) => $this->finishSupplierRow($r))
            ->sortByDesc('commandes_ttc')
            ->values();

        $pct = fn (float $part, float $base): float => $base > 0.009 ? round($part / $base * 100, 1) : 0.0;

        $repartition = [];
        foreach ([
            ['paye', 'Payés', true],
            ['inst', 'En instance', true],
            ['report', 'Reportés', true],
            ['imp', 'Impayés', true],
            ['deva', 'Dévalidés', true],
            ['surplus', 'Surplus', false],
        ] as [$key, $label, $hasNet]) {
            $ttc = round($totals[$key], 2);
            $repartition[] = [
                'key' => $key,
                'label' => $label,
                'ttc' => $ttc,
                'net' => $hasNet ? round($totals['net_'.$key], 2) : null,
                'pct' => $pct($ttc, $reglementsTotal),
            ];
        }

        $surplusTotal = round($totals['surplus'], 2);
        $coverage = ($totals['paye'] + $totals['inst'] + $totals['surplus']);
        $alertes = $request->boolean('skip_alertes') ? [] : $this->alertes($this->surplusRows($supplierId));

        return response()->json([
            'data' => [
                'kpi' => [
                    'commandes_ttc' => round($totals['commandes_ttc'], 2),
                    'commandes_ht' => round($totals['commandes_ht'], 2),
                    'reglements_ttc' => round($reglementsTotal, 2),
                    'reglements_net' => round($reglementsNet, 2),
                    'reste_a_payer' => round($totals['commandes_ttc'] - $coverage, 2),
                ],
                'repartition' => $repartition,
                'surplus' => [
                    'total' => $surplusTotal,
                    'credit' => round($totals['credit'], 2),
                    'attendu' => round($totals['attendu'], 2),
                    'recu' => round($totals['recu'], 2),
                    'pct_credit' => $pct($totals['credit'], $surplusTotal),
                    'pct_attendu' => $pct($totals['attendu'], $surplusTotal),
                    'pct_recu' => $pct($totals['recu'], $surplusTotal),
                ],
                'monthly' => collect($months)->map(fn (array $m) => array_map(
                    fn ($v) => is_float($v) ? round($v, 2) : $v,
                    $m
                ))->values(),
                'suppliers' => $rows,
                'indicateurs' => [
                    'taux_paye' => $pct($totals['paye'], $reglementsTotal),
                    'taux_instance' => $pct($totals['inst'], $reglementsTotal),
                    'taux_impaye' => $pct($totals['imp'] + $totals['report'], $reglementsTotal),
                    'taux_deva' => $pct($totals['deva'], $reglementsTotal),
                    'taux_surplus' => $pct($totals['surplus'], $reglementsTotal),
                    'taux_couverture' => $pct($coverage, $totals['commandes_ttc']),
                ],
                'alertes' => $alertes,
            ],
            'meta' => [
                'exercice' => $year,
                'mois' => $mois,
                'supplier_id' => $supplierId,
                'has_tva' => $hasTva,
            ],
        ]);
    }

    /** Liste des surplus (suivi crédit / à récupérer / reçu). */
    public function surplus(Request $request)
    {
        $supplierId = $request->filled('supplier_id') ? (int) $request->supplier_id : null;
        $etat = (string) $request->input('etat', '');
        $year = $request->filled('exercice') ? $this->year($request) : null;
        $mois = $year ? $this->mois($request, $year) : null;

        $rows = $this->surplusRows($supplierId)
            ->filter(function (array $r) use ($etat, $year, $mois) {
                if ($etat !== '' && $r['etat'] !== $etat) {
                    return false;
                }
                if ($year && substr($r['payment_date_raw'], 0, 4) !== (string) $year) {
                    return false;
                }
                if ($mois && substr($r['payment_date_raw'], 0, 7) !== $mois) {
                    return false;
                }

                return true;
            })
            ->values();

        return response()->json([
            'data' => $rows->map(fn (array $r) => collect($r)->except('payment_date_raw')->all())->values(),
            'meta' => [
                'count' => $rows->count(),
                'total_surplus' => round($rows->sum('surplus'), 2),
                'total_credit' => round($rows->sum('credit'), 2),
                'total_attendu' => round($rows->sum('attendu'), 2),
                'total_recu' => round($rows->sum('recu'), 2),
            ],
        ]);
    }

    /** Demander / enregistrer / annuler un remboursement de surplus. */
    public function refund(Request $request, SupplierPayment $supplierPayment)
    {
        $validated = $request->validate([
            'action' => 'required|in:demander,recevoir,annuler',
            'montant' => 'nullable|numeric|min:0.01',
            'date' => 'nullable|date',
            'remarque' => 'nullable|string|max:500',
        ]);

        $current = $this->surplusRows(null, $supplierPayment->id)->first();
        if (! $current) {
            return response()->json(['message' => 'Ce règlement n\'a pas de surplus.'], 422);
        }

        $surplus = (float) $current['surplus'];
        $existing = SupplierSurplusRefund::query()->where('supplier_payment_id', $supplierPayment->id)->first();
        $action = $validated['action'];
        $date = isset($validated['date']) ? Carbon::parse($validated['date'])->toDateString() : now()->toDateString();

        if ($action === 'annuler') {
            if ($existing && (float) $existing->montant_recu > 0.009) {
                return response()->json(['message' => 'Un remboursement a déjà été encaissé : annulation impossible.'], 422);
            }
            $existing?->delete();
        } elseif ($action === 'demander') {
            $montant = round((float) ($validated['montant'] ?? $surplus), 2);
            if ($montant > $surplus + 0.009) {
                return response()->json(['message' => 'Le montant dépasse le surplus ('.number_format($surplus, 2, '.', '').').'], 422);
            }
            if ($existing && $montant + 0.009 < (float) $existing->montant_recu) {
                return response()->json(['message' => 'Le montant est inférieur au remboursement déjà reçu.'], 422);
            }
            SupplierSurplusRefund::updateOrCreate(
                ['supplier_payment_id' => $supplierPayment->id],
                [
                    'montant_attendu' => $montant,
                    'date_demande' => $existing?->date_demande ?? $date,
                    'remarque' => $validated['remarque'] ?? $existing?->remarque,
                    'user_id' => $request->user()->id,
                ]
            );
        } else { // recevoir
            if (! $existing || (float) $existing->montant_attendu <= 0.009) {
                return response()->json(['message' => 'Aucun remboursement demandé pour ce surplus.'], 422);
            }
            $montant = round((float) ($validated['montant'] ?? $existing->montant_attendu), 2);
            if ($montant > (float) $existing->montant_attendu + 0.009) {
                return response()->json(['message' => 'Le montant reçu dépasse le remboursement attendu.'], 422);
            }
            $existing->update([
                'montant_recu' => $montant,
                'date_reception' => $date,
                'remarque' => $validated['remarque'] ?? $existing->remarque,
                'user_id' => $request->user()->id,
            ]);
        }

        return response()->json([
            'message' => 'Suivi du surplus mis à jour',
            'data' => collect($this->surplusRows(null, $supplierPayment->id)->first())->except('payment_date_raw')->all(),
        ]);
    }

    /* ───────────── helpers ───────────── */

    private function year(Request $request): int
    {
        $year = (int) $request->input('exercice', now()->year);

        return ($year >= 2000 && $year <= 2100) ? $year : (int) now()->year;
    }

    private function mois(Request $request, int $year): ?string
    {
        $mois = (string) $request->input('mois', '');

        return (preg_match('/^\d{4}-\d{2}$/', $mois) && str_starts_with($mois, $year.'-')) ? $mois : null;
    }

    private function bucketFor(?string $statut): string
    {
        return match ($statut ?: 'Inst') {
            'Payé' => 'paye',
            'Report' => 'report',
            'Imp' => 'imp',
            'Dévalidé' => 'deva',
            default => 'inst',
        };
    }

    private function blankMonth(int $month): array
    {
        return [
            'month' => $month,
            'label' => self::MONTH_LABELS[$month - 1],
            'commandes' => 0.0,
            'paye' => 0.0, 'inst' => 0.0, 'report' => 0.0, 'imp' => 0.0, 'deva' => 0.0,
            'surplus' => 0.0,
        ];
    }

    private function blankTotals(): array
    {
        $t = [
            'commandes_ttc' => 0.0, 'commandes_ht' => 0.0,
            'surplus' => 0.0, 'credit' => 0.0, 'attendu' => 0.0, 'recu' => 0.0,
        ];
        foreach (self::BUCKETS as $b) {
            $t[$b] = 0.0;
            $t['net_'.$b] = 0.0;
        }

        return $t;
    }

    /** @return array<string, mixed> reference to the supplier row (created on demand) */
    private function &supplierRow(array &$suppliers, int $id, Collection $names): array
    {
        if (! isset($suppliers[$id])) {
            $suppliers[$id] = $this->blankTotals() + [
                'supplier_id' => $id,
                'fournisseur' => $names->get($id) ?? '—',
            ];
        }

        return $suppliers[$id];
    }

    private function finishSupplierRow(array $r): array
    {
        $reglements = $r['surplus'];
        foreach (self::BUCKETS as $b) {
            $reglements += $r[$b];
        }
        $coverage = $r['paye'] + $r['inst'] + $r['surplus'];

        $out = [
            'supplier_id' => $r['supplier_id'],
            'fournisseur' => $r['fournisseur'],
            'commandes_ttc' => round($r['commandes_ttc'], 2),
            'commandes_ht' => round($r['commandes_ht'], 2),
            'reglements_ttc' => round($reglements, 2),
            'surplus' => round($r['surplus'], 2),
            'credit' => round($r['credit'], 2),
            'attendu' => round($r['attendu'], 2),
            'recu' => round($r['recu'], 2),
            'reste_a_payer' => round($r['commandes_ttc'] - $coverage, 2),
        ];
        foreach (self::BUCKETS as $b) {
            $out[$b] = round($r[$b], 2);
            $out['net_'.$b] = round($r['net_'.$b], 2);
        }

        return $out;
    }

    /**
     * Un règlement = une ligne, avec le total affecté aux bons et sa version « net ».
     *
     * @return Collection<int, array<string, mixed>>
     */
    private function paymentFacts(Carbon $from, Carbon $to, ?int $supplierId): Collection
    {
        $allocations = '(SELECT a.supplier_payment_id, SUM(a.amount) AS alloc, '
            .'SUM(a.amount * CASE WHEN po.total_ttc > 0 THEN po.total_ht / po.total_ttc ELSE 1 END) AS alloc_net '
            .'FROM supplier_payment_allocations a JOIN purchase_orders po ON po.id = a.purchase_order_id '
            .'GROUP BY a.supplier_payment_id) x';

        return DB::table('supplier_payments as p')
            ->leftJoin(DB::raw($allocations), 'x.supplier_payment_id', '=', 'p.id')
            ->whereBetween('p.payment_date', [$from->toDateString(), $to->toDateString()])
            ->when($supplierId, fn ($q, $id) => $q->where('p.supplier_id', $id))
            ->get([
                'p.id', 'p.supplier_id', 'p.payment_date', 'p.montant', 'p.statut',
                DB::raw('COALESCE(x.alloc, 0) AS alloc'),
                DB::raw('COALESCE(x.alloc_net, 0) AS alloc_net'),
            ])
            ->map(fn ($r) => [
                'id' => (int) $r->id,
                'supplier_id' => (int) $r->supplier_id,
                'date' => (string) $r->payment_date,
                'montant' => round((float) $r->montant, 2),
                'statut' => $r->statut,
                'alloc' => round((float) $r->alloc, 2),
                'alloc_net' => round((float) $r->alloc_net, 2),
            ]);
    }

    /**
     * Règlements (Inst / Payé) dont le montant dépasse ce qui est affecté aux bons.
     *
     * @return Collection<int, array<string, mixed>>
     */
    private function surplusRows(?int $supplierId, ?int $paymentId = null): Collection
    {
        $rows = DB::table('supplier_payments as p')
            ->leftJoin('supplier_payment_allocations as a', 'a.supplier_payment_id', '=', 'p.id')
            ->leftJoin('suppliers as s', 's.id', '=', 'p.supplier_id')
            ->leftJoin('supplier_surplus_refunds as r', 'r.supplier_payment_id', '=', 'p.id')
            ->where(fn ($w) => $w->whereNull('p.statut')->orWhereNotIn('p.statut', PaymentSettlement::NON_SETTLING_STATUTS))
            ->when($supplierId, fn ($q, $id) => $q->where('p.supplier_id', $id))
            ->when($paymentId, fn ($q, $id) => $q->where('p.id', $id))
            ->groupBy(
                'p.id', 'p.reference', 'p.supplier_id', 'p.payment_date', 'p.montant', 'p.statut',
                's.name', 'r.montant_attendu', 'r.montant_recu', 'r.date_demande', 'r.date_reception', 'r.remarque'
            )
            ->havingRaw('p.montant - COALESCE(SUM(a.amount), 0) > 0.009')
            ->orderBy('p.payment_date')
            ->orderBy('p.id')
            ->selectRaw(
                'p.id, p.reference, p.supplier_id, p.payment_date, p.montant, p.statut, s.name AS supplier_name, '
                .'COALESCE(SUM(a.amount), 0) AS alloc, COUNT(a.id) AS alloc_count, '
                .'r.montant_attendu, r.montant_recu, r.date_demande, r.date_reception, r.remarque'
            )
            ->get();

        return $rows->map(function ($r) {
            $surplus = round((float) $r->montant - (float) $r->alloc, 2);
            $demande = min(round((float) ($r->montant_attendu ?? 0), 2), $surplus);
            $recu = min(round((float) ($r->montant_recu ?? 0), 2), $demande);
            $date = Carbon::parse($r->payment_date);

            $etat = 'credit';
            if ($demande > 0.009) {
                $etat = ($recu + 0.009 >= $surplus) ? 'recu' : 'a_recuperer';
            }

            return [
                'payment_id' => (int) $r->id,
                'reference' => $r->reference,
                'supplier_id' => (int) $r->supplier_id,
                'fournisseur' => $r->supplier_name ?? '—',
                'payment_date' => $date->format('d/m/Y'),
                'payment_date_raw' => $date->toDateString(),
                'statut' => $r->statut ?: 'Inst',
                'montant' => round((float) $r->montant, 2),
                'affecte' => round((float) $r->alloc, 2),
                'surplus' => $surplus,
                'credit' => round($surplus - $demande, 2),
                'attendu' => round($demande - $recu, 2),
                'demande' => $demande,
                'recu' => $recu,
                'etat' => $etat,
                'non_affecte' => (int) $r->alloc_count === 0,
                'age_jours' => (int) $date->diffInDays(now()->startOfDay()),
                'date_demande' => $r->date_demande ? Carbon::parse($r->date_demande)->format('d/m/Y') : null,
                'date_reception' => $r->date_reception ? Carbon::parse($r->date_reception)->format('d/m/Y') : null,
                'remarque' => $r->remarque,
            ];
        })->values();
    }

    /** @param  Collection<int, array<string, mixed>>  $rows */
    private function alertes(Collection $rows): array
    {
        $pack = fn (Collection $c, string $field): array => [
            'count' => $c->count(),
            'montant' => round($c->sum($field), 2),
        ];

        return [
            'credit_30' => $pack($rows->filter(fn ($r) => $r['credit'] > 0.009 && $r['age_jours'] > 30), 'credit'),
            'credit_90' => $pack($rows->filter(fn ($r) => $r['credit'] > 0.009 && $r['age_jours'] > 90), 'credit'),
            'remboursements_attente' => $pack($rows->filter(fn ($r) => $r['attendu'] > 0.009), 'attendu'),
            'non_affectes' => $pack($rows->filter(fn ($r) => $r['non_affecte']), 'surplus'),
        ];
    }
}
