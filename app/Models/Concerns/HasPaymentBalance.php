<?php

namespace App\Models\Concerns;

use App\Support\PaymentSettlement;

trait HasPaymentBalance
{
    public function effectiveMontantPaye(): float
    {
        $this->loadMissing(['paymentAllocations.payment']);

        return round((float) $this->paymentAllocations
            ->filter(fn ($allocation) => $this->allocationCountsAsPaid($allocation))
            ->sum('amount'), 2);
    }

    /**
     * Recalcule montant payé + statut du bon à partir de ses règlements.
     * Un seul règlement : le bon suit son statut. Plusieurs : voir PaymentSettlement::orderAction().
     */
    public function syncPaymentAction(): void
    {
        $this->unsetRelation('paymentAllocations');
        $this->load(['paymentAllocations.payment']);

        $allocations = $this->paymentAllocations
            ->filter(fn ($a) => round((float) ($a->amount ?? 0), 2) > 0)
            ->values();

        $paid = $this->effectiveMontantPaye();
        $total = round((float) $this->total_ttc, 2);

        $this->forceFill([
            'montant_paye' => $paid,
            'payment_action' => PaymentSettlement::orderAction($allocations, $total, $paid),
        ])->saveQuietly();
    }

    public function computeSolde(): float
    {
        $montantBon = round((float) $this->total_ttc, 2);

        return round(max($montantBon - $this->effectiveMontantPaye(), 0), 2);
    }

    protected function allocationCountsAsPaid($allocation): bool
    {
        $amount = round((float) ($allocation->amount ?? 0), 2);
        if ($amount <= 0) {
            return false;
        }

        return PaymentSettlement::effectiveCreditAmount(
            $amount,
            $allocation->payment?->statut,
            $allocation->action,
        ) > 0;
    }
}
