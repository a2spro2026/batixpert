<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupplierSurplusRefund extends Model
{
    protected $fillable = [
        'supplier_payment_id', 'montant_attendu', 'montant_recu',
        'date_demande', 'date_reception', 'remarque', 'user_id',
    ];

    protected function casts(): array
    {
        return [
            'montant_attendu' => 'decimal:2',
            'montant_recu' => 'decimal:2',
            'date_demande' => 'date',
            'date_reception' => 'date',
        ];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(SupplierPayment::class, 'supplier_payment_id');
    }
}
