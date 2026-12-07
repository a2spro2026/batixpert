<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

trait PaginatesPaymentList
{
    /**
     * Liste des règlements triée (date desc, id desc).
     * - sans `page` / `per_page` : tout (ex. modal « Importer règlement »)
     * - avec `page` : 50 par défaut ; `focus_id` renvoie la page qui contient ce règlement.
     *
     * @return array{0: \Illuminate\Support\Collection, 1: array<string, int>|null}
     */
    protected function paginatedPayments(Builder $query, Request $request): array
    {
        if (! $request->filled('page') && ! $request->filled('per_page')) {
            return [(clone $query)->latest('payment_date')->latest('id')->get(), null];
        }

        $perPage = min(max((int) $request->input('per_page', 50), 1), 200);
        $total = (clone $query)->count();
        $lastPage = max((int) ceil($total / $perPage), 1);
        $page = max((int) $request->input('page', 1), 1);

        if ($request->filled('focus_id')) {
            $focus = (clone $query)->whereKey((int) $request->input('focus_id'))->first();
            if ($focus) {
                $date = $focus->getRawOriginal('payment_date');
                $before = (clone $query)->where(function ($q) use ($date, $focus) {
                    $q->where('payment_date', '>', $date)
                        ->orWhere(function ($q2) use ($date, $focus) {
                            $q2->where('payment_date', $date)->where('id', '>', $focus->id);
                        });
                })->count();
                $page = intdiv($before, $perPage) + 1;
            }
        }

        $page = min($page, $lastPage);

        $payments = (clone $query)
            ->latest('payment_date')
            ->latest('id')
            ->forPage($page, $perPage)
            ->get();

        return [$payments, [
            'current_page' => $page,
            'last_page' => $lastPage,
            'per_page' => $perPage,
            'total' => $total,
        ]];
    }
}
