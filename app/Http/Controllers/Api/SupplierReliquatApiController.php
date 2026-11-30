<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\PurchaseOrder;
use App\Models\SupplierPayment;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;

class SupplierReliquatApiController extends Controller
{
    public function index(Request $request)
    {
        $mois = (string) $request->input('mois', '');
        $supplierId = $request->input('supplier_id');
        $client = mb_strtolower(trim((string) $request->input('client', '')));
        $clientKey = $client !== '' ? $this->normalizeClientKey($client) : '';

        $reglementsParBon = $this->reglementsParBon($supplierId);

        $orders = PurchaseOrder::query()
            ->with('supplier')
            ->where('status', '!=', 'annule')
            ->whereIn('id', array_keys($reglementsParBon))
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->when(preg_match('/^\d{4}-\d{2}$/', $mois), function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('order_date', $year)->whereMonth('order_date', $month);
            })
            ->orderBy('order_date')
            ->orderBy('id')
            ->get();

        $clientsByNorm = Client::query()
            ->get(['id', 'name'])
            ->keyBy(fn (Client $c) => $this->normalizeClientKey($c->name));

        $groups = [];

        foreach ($orders as $order) {
            $clientName = trim((string) ($order->client_livre ?? ''));
            $norm = $this->normalizeClientKey($clientName);

            if ($clientKey !== '' && $norm !== $clientKey) {
                continue;
            }

            $montantBon = round((float) $order->total_ttc, 2);
            $totalReg = round($reglementsParBon[$order->id] ?? 0, 2);
            $reliquat = round($totalReg - $montantBon, 2);

            if ($reliquat <= 0.009) {
                continue;
            }

            $key = ((int) $order->supplier_id).'|'.$norm;
            if (! isset($groups[$key])) {
                $matchedClient = $norm !== '' ? ($clientsByNorm->get($norm) ?? null) : null;
                $preferredClientName = $clientName !== '' ? $clientName : ($matchedClient?->name ?? '—');

                $groups[$key] = [
                    'supplier_id' => $order->supplier_id,
                    'fournisseur' => $order->supplier?->name,
                    'client_id' => $matchedClient?->id,
                    'client' => $preferredClientName,
                    'total_ba' => 0.0,
                    'total_reg' => 0.0,
                    'reliquat' => 0.0,
                    'bons' => 0,
                ];
            } else {
                // Préférer le libellé client avec espaces (lecture plus claire)
                $current = $groups[$key]['client'];
                if (substr_count($clientName, ' ') > substr_count((string) $current, ' ')) {
                    $groups[$key]['client'] = $clientName;
                }
            }

            $groups[$key]['total_ba'] = round($groups[$key]['total_ba'] + $montantBon, 2);
            $groups[$key]['total_reg'] = round($groups[$key]['total_reg'] + $totalReg, 2);
            $groups[$key]['reliquat'] = round($groups[$key]['reliquat'] + $reliquat, 2);
            $groups[$key]['bons']++;
        }

        $rows = collect($groups)
            ->values()
            ->sortBy([
                ['fournisseur', 'asc'],
                ['client', 'asc'],
            ])
            ->values()
            ->map(function (array $row, int $index) {
                return [
                    'id' => $index + 1,
                    'supplier_id' => $row['supplier_id'],
                    'fournisseur' => $row['fournisseur'],
                    'client_id' => $row['client_id'],
                    'client' => $row['client'],
                    'total_ba' => $row['total_ba'],
                    'total_reg' => $row['total_reg'],
                    'reliquat' => $row['reliquat'],
                    'bons' => $row['bons'],
                ];
            });

        return response()->json([
            'data' => $rows,
            'meta' => [
                'count' => $rows->count(),
                'total_montant_bon' => round($rows->sum('total_ba'), 2),
                'total_reg' => round($rows->sum('total_reg'), 2),
                'total_reliquat' => round($rows->sum('reliquat'), 2),
            ],
        ]);
    }

    private function normalizeClientKey(string $name): string
    {
        $name = mb_strtolower(trim($name));

        return preg_replace('/\s+/u', '', $name) ?? $name;
    }

    /**
     * Effective settlement per purchase order, including the part of a payment
     * that exceeds what was allocated (credited to the last bon it settles).
     *
     * @return array<int, float>
     */
    private function reglementsParBon($supplierId): array
    {
        $payments = SupplierPayment::query()
            ->with('allocations')
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->get();

        $totals = [];

        foreach ($payments as $payment) {
            if (! PaymentSettlement::paymentStatutCountsAsPaid($payment->statut)) {
                continue;
            }

            $allocations = $payment->allocations
                ->filter(fn ($a) => PaymentSettlement::effectiveCreditAmount(
                    (float) $a->amount,
                    $payment->statut,
                    $a->action,
                ) > 0)
                ->sortBy('id');

            if ($allocations->isEmpty()) {
                continue;
            }

            foreach ($allocations as $allocation) {
                $totals[$allocation->purchase_order_id] = ($totals[$allocation->purchase_order_id] ?? 0)
                    + round((float) $allocation->amount, 2);
            }

            $surplus = round((float) $payment->montant - (float) $payment->allocations->sum('amount'), 2);
            if ($surplus > 0.009) {
                $lastOrderId = $allocations->last()->purchase_order_id;
                $totals[$lastOrderId] = ($totals[$lastOrderId] ?? 0) + $surplus;
            }
        }

        return $totals;
    }
}
