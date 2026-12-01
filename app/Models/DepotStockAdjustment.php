<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DepotStockAdjustment extends Model
{
    protected $fillable = [
        'depot',
        'article_key',
        'article_reference',
        'designation',
        'qty_adjust',
    ];

    protected function casts(): array
    {
        return [
            'qty_adjust' => 'decimal:3',
        ];
    }
}
