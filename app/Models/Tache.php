<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Tache extends Model
{
    protected $fillable = [
        'reference',
        'tache_date',
        'titre',
        'description',
        'concerne',
        'statut',
        'montant',
        'montant_paye',
        'reglements',
        'solde',
        'type',
        'remarque',
        'date_execution',
        'date_encaissement',
        'pieces_jointes',
        'user_id',
    ];

    protected function casts(): array
    {
        return [
            'tache_date' => 'date',
            'date_execution' => 'date',
            'date_encaissement' => 'date',
            'montant' => 'decimal:2',
            'montant_paye' => 'decimal:2',
            'solde' => 'decimal:2',
            'pieces_jointes' => 'array',
            'reglements' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
