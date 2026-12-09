<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteDailyStat extends Model
{
    protected $fillable = [
        'stat_date',
        'visits',
        'pageviews',
        'contact_clicks',
        'espace_pro_clicks',
    ];

    protected function casts(): array
    {
        return [
            'stat_date' => 'date',
            'visits' => 'integer',
            'pageviews' => 'integer',
            'contact_clicks' => 'integer',
            'espace_pro_clicks' => 'integer',
        ];
    }

    public static function today(): self
    {
        return static::query()->firstOrCreate(
            ['stat_date' => now()->toDateString()],
            [
                'visits' => 0,
                'pageviews' => 0,
                'contact_clicks' => 0,
                'espace_pro_clicks' => 0,
            ]
        );
    }

    public static function bump(string $column, int $by = 1): void
    {
        $row = static::today();
        $row->increment($column, max($by, 1));
    }
}
