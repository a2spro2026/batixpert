<?php

namespace App\Support;

class PaymentSettlement
{
    public const NON_SETTLING_STATUTS = ['Imp', 'Dévalidé', 'Report'];

    public const NON_SETTLING_ACTIONS = ['Imp', 'Dévalidé', 'Report'];

    /** Esp / Vir / Vers → Payé directement ; Chq / Eff (ou vide) → Inst, modifiable à la main. */
    public static function defaultStatutForReglement(?string $reglement): string
    {
        return in_array($reglement, ['Esp', 'Vir', 'Vers'], true) ? 'Payé' : 'Inst';
    }

    /**
     * Statut d'un bon selon ses règlements (allocations > 0).
     * - aucun règlement : Inst
     * - un seul règlement : le bon le suit (Payé seulement si le bon est soldé)
     * - plusieurs : Imp si l'un est Imp ; Payé si soldé et tous Payé ; sinon Inst
     */
    public static function orderAction($allocations, float $total, float $paid): string
    {
        if ($allocations->isEmpty()) {
            return 'Inst';
        }

        $statuts = $allocations->map(fn ($a) => $a->payment?->statut ?: 'Inst');
        $soldeOk = $total > 0 && $paid + 0.009 >= $total;

        if ($statuts->contains('Imp')) {
            return 'Imp';
        }

        if ($allocations->count() === 1) {
            $statut = $statuts->first();
            if ($statut === 'Payé') {
                return $soldeOk ? 'Payé' : 'Inst';
            }

            return $statut;
        }

        return ($soldeOk && $statuts->every(fn ($s) => $s === 'Payé')) ? 'Payé' : 'Inst';
    }

    public static function paymentStatutCountsAsPaid(?string $statut): bool
    {
        return ! in_array($statut ?: 'Inst', self::NON_SETTLING_STATUTS, true);
    }

    public static function allocationActionCountsAsPaid(?string $action): bool
    {
        return ! in_array($action ?: 'Payé', self::NON_SETTLING_ACTIONS, true);
    }

    public static function effectiveCreditAmount(float $amount, ?string $paymentStatut, ?string $allocationAction = null): float
    {
        $amount = round($amount, 2);
        if ($amount <= 0) {
            return 0.0;
        }

        if (! self::paymentStatutCountsAsPaid($paymentStatut)) {
            return 0.0;
        }

        if ($allocationAction !== null && ! self::allocationActionCountsAsPaid($allocationAction)) {
            return 0.0;
        }

        return $amount;
    }
}
