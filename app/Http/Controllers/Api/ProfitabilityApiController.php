<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Charge;
use App\Models\PurchaseOrder;
use App\Models\SaleOrder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * Rentabilité = chiffre d'affaires (bons de vente) − achats (bons d'achat) − charges.
 *
 * Les charges sont saisies sans distinction HT / TTC : le même montant est retranché
 * dans les deux colonnes. Les colonnes HT ne sont utiles que lorsque les bons portent de la TVA.
 */
class ProfitabilityApiController extends Controller
{
    private const MONTH_LABELS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];

    public function index(Request $request)
    {
        $year = (int) $request->input('exercice', now()->year);
        if ($year < 2000 || $year > 2100) {
            $year = (int) now()->year;
        }
        $mois = (string) $request->input('mois', '');
        $mois = (preg_match('/^\d{4}-\d{2}$/', $mois) && str_starts_with($mois, $year.'-')) ? $mois : null;

        $from = Carbon::create($year, 1, 1)->toDateString();
        $to = Carbon::create($year, 12, 31)->toDateString();
        $inPeriod = fn (Carbon $d): bool => $mois === null || $d->format('Y-m') === $mois;

        $notCancelled = fn ($q) => $q->whereNull('status')->orWhere('status', '!=', 'annule');

        $sales = SaleOrder::query()
            ->where($notCancelled)
            ->whereBetween('order_date', [$from, $to])
            ->get(['order_date', 'total_ht', 'total_ttc']);

        $purchases = PurchaseOrder::query()
            ->where($notCancelled)
            ->whereBetween('order_date', [$from, $to])
            ->get(['order_date', 'total_ht', 'total_ttc']);

        $charges = Charge::query()
            ->whereBetween('charge_date', [$from, $to])
            ->get(['charge_date', 'designation', 'beneficiaire', 'montant']);

        $months = [];
        for ($m = 1; $m <= 12; $m++) {
            $months[$m] = [
                'month' => $m,
                'label' => self::MONTH_LABELS[$m - 1],
                'ca' => 0.0, 'achats' => 0.0, 'charges' => 0.0, 'resultat' => 0.0,
            ];
        }

        $t = ['ca_ttc' => 0.0, 'ca_ht' => 0.0, 'achats_ttc' => 0.0, 'achats_ht' => 0.0, 'charges' => 0.0];
        $hasTva = false;
        $detail = [];

        foreach ($sales as $o) {
            $d = Carbon::parse($o->order_date);
            $months[$d->month]['ca'] += (float) $o->total_ttc;
            if (! $inPeriod($d)) {
                continue;
            }
            $t['ca_ttc'] += (float) $o->total_ttc;
            $t['ca_ht'] += (float) $o->total_ht;
            $hasTva = $hasTva || abs((float) $o->total_ttc - (float) $o->total_ht) > 0.009;
        }

        foreach ($purchases as $o) {
            $d = Carbon::parse($o->order_date);
            $months[$d->month]['achats'] += (float) $o->total_ttc;
            if (! $inPeriod($d)) {
                continue;
            }
            $t['achats_ttc'] += (float) $o->total_ttc;
            $t['achats_ht'] += (float) $o->total_ht;
            $hasTva = $hasTva || abs((float) $o->total_ttc - (float) $o->total_ht) > 0.009;
        }

        foreach ($charges as $c) {
            $d = Carbon::parse($c->charge_date);
            $months[$d->month]['charges'] += (float) $c->montant;
            if (! $inPeriod($d)) {
                continue;
            }
            $t['charges'] += (float) $c->montant;
            $label = trim((string) ($c->designation ?: $c->beneficiaire ?: 'Autres'));
            $detail[$label] = ($detail[$label] ?? 0.0) + (float) $c->montant;
        }

        foreach ($months as $m => $row) {
            $months[$m]['resultat'] = $row['ca'] - $row['achats'] - $row['charges'];
            foreach (['ca', 'achats', 'charges', 'resultat'] as $k) {
                $months[$m][$k] = round($months[$m][$k], 2);
            }
        }

        arsort($detail);
        $top = array_slice($detail, 0, 8, true);
        $others = array_sum(array_slice($detail, 8, null, true));
        $chargesDetail = [];
        foreach ($top as $label => $montant) {
            $chargesDetail[] = ['designation' => $label, 'montant' => round($montant, 2)];
        }
        if ($others > 0.009) {
            $chargesDetail[] = ['designation' => 'Autres', 'montant' => round($others, 2)];
        }

        $line = function (string $key, string $label, float $ttc, float $ht) use ($t): array {
            $rate = fn (float $v, float $base): ?float => $base > 0.009 ? round($v / $base * 100, 1) : null;

            return [
                'key' => $key,
                'label' => $label,
                'ttc' => round($ttc, 2),
                'ht' => round($ht, 2),
                'taux_ttc' => $rate($ttc, $t['ca_ttc']),
                'taux_ht' => $rate($ht, $t['ca_ht']),
            ];
        };

        $totalChargesTtc = $t['achats_ttc'] + $t['charges'];
        $totalChargesHt = $t['achats_ht'] + $t['charges'];
        $margeBruteTtc = $t['ca_ttc'] - $t['achats_ttc'];
        $margeBruteHt = $t['ca_ht'] - $t['achats_ht'];
        $resultatTtc = $t['ca_ttc'] - $totalChargesTtc;
        $resultatHt = $t['ca_ht'] - $totalChargesHt;

        return response()->json([
            'data' => [
                'lignes' => [
                    $line('ca', 'Chiffre d\'affaires (bons de vente)', $t['ca_ttc'], $t['ca_ht']),
                    $line('achats', 'Achats (bons d\'achat)', $t['achats_ttc'], $t['achats_ht']),
                    $line('marge_brute', 'Marge brute', $margeBruteTtc, $margeBruteHt),
                    $line('charges', 'Charges d\'exploitation', $t['charges'], $t['charges']),
                    $line('total_charges', 'Total achats + charges', $totalChargesTtc, $totalChargesHt),
                    $line('resultat', 'Résultat', $resultatTtc, $resultatHt),
                ],
                'monthly' => array_values($months),
                'charges_detail' => $chargesDetail,
            ],
            'meta' => [
                'exercice' => $year,
                'mois' => $mois,
                'has_tva' => $hasTva,
            ],
        ]);
    }
}
