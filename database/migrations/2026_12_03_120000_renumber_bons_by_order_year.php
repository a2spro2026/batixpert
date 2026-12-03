<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Les n° B-A / B-V utilisaient l'année du jour au lieu de l'année de la date du bon.
 * Renumérote les bons dont le préfixe ne correspond pas à l'exercice de leur date
 * (ex. bon 2025 saisi en 2026 : B-A26/0007 → B-A25/0001), par date puis ancien n°.
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->renumber('purchase_orders', 'B-A');
        $this->renumber('sales_orders', 'B-V');
    }

    public function down(): void
    {
        // Irréversible : l'ancien numéro n'est pas conservé.
    }

    private function renumber(string $table, string $letter): void
    {
        if (! DB::getSchemaBuilder()->hasTable($table)) {
            return;
        }

        $pattern = '/^'.preg_quote($letter, '/').'(\d{2})\/(\d+)$/';

        DB::transaction(function () use ($table, $letter, $pattern) {
            $rows = DB::table($table)->orderBy('order_date')->orderBy('id')->get(['id', 'reference', 'order_date']);

            $counters = [];
            $mismatched = [];

            foreach ($rows as $row) {
                if (! preg_match($pattern, (string) $row->reference, $m) || ! $row->order_date) {
                    continue;
                }

                $yy = substr((string) $row->order_date, 2, 2);
                $n = (int) $m[2];

                if ($m[1] === $yy) {
                    $counters[$yy] = max($counters[$yy] ?? 0, $n);
                } else {
                    $mismatched[] = ['id' => $row->id, 'yy' => $yy, 'old' => $row->reference];
                }
            }

            if ($mismatched === []) {
                return;
            }

            // Libère d'abord les références (colonne unique) pour éviter toute collision.
            foreach ($mismatched as $item) {
                DB::table($table)->where('id', $item['id'])->update(['reference' => 'TMP-'.$item['id']]);
            }

            foreach ($mismatched as $item) {
                $counters[$item['yy']] = ($counters[$item['yy']] ?? 0) + 1;
                $new = $letter.$item['yy'].'/'.str_pad((string) $counters[$item['yy']], 4, '0', STR_PAD_LEFT);
                DB::table($table)->where('id', $item['id'])->update(['reference' => $new]);
                echo "  {$item['old']} -> {$new}\n";
            }
        });
    }
};
