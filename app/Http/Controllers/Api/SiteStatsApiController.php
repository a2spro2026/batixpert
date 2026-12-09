<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Prospect;
use App\Models\SiteDailyStat;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class SiteStatsApiController extends Controller
{
    public function index(Request $request)
    {
        $from = $request->filled('from')
            ? Carbon::parse($request->from)->startOfDay()
            : now()->startOfMonth();
        $to = $request->filled('to')
            ? Carbon::parse($request->to)->endOfDay()
            : now()->endOfDay();

        $stats = SiteDailyStat::query()
            ->whereBetween('stat_date', [$from->toDateString(), $to->toDateString()])
            ->orderByDesc('stat_date')
            ->get();

        $prospectsByDay = Prospect::query()
            ->whereBetween('created_at', [$from, $to])
            ->selectRaw('DATE(created_at) as d, COUNT(*) as c')
            ->groupBy('d')
            ->pluck('c', 'd');

        $rows = $stats->map(function (SiteDailyStat $row) use ($prospectsByDay) {
            $date = $row->stat_date->format('Y-m-d');

            return [
                'date' => $row->stat_date->format('d/m/Y'),
                'date_raw' => $date,
                'visits' => (int) $row->visits,
                'pageviews' => (int) $row->pageviews,
                'contact_clicks' => (int) $row->contact_clicks,
                'espace_pro_clicks' => (int) $row->espace_pro_clicks,
                'prospects' => (int) ($prospectsByDay[$date] ?? 0),
            ];
        })->values();

        // Jours avec des demandes mais sans hit stats (ex. avant le compteur).
        foreach ($prospectsByDay as $date => $count) {
            if ($rows->contains(fn ($r) => $r['date_raw'] === $date)) {
                continue;
            }
            $carbon = Carbon::parse($date);
            if ($carbon->lt($from) || $carbon->gt($to)) {
                continue;
            }
            $rows->push([
                'date' => $carbon->format('d/m/Y'),
                'date_raw' => $date,
                'visits' => 0,
                'pageviews' => 0,
                'contact_clicks' => 0,
                'espace_pro_clicks' => 0,
                'prospects' => (int) $count,
            ]);
        }

        $rows = $rows->sortByDesc('date_raw')->values();

        $totals = [
            'visits' => $rows->sum('visits'),
            'pageviews' => $rows->sum('pageviews'),
            'contact_clicks' => $rows->sum('contact_clicks'),
            'espace_pro_clicks' => $rows->sum('espace_pro_clicks'),
            'prospects' => $rows->sum('prospects'),
            'days' => $rows->count(),
        ];

        return response()->json([
            'data' => $rows,
            'meta' => [
                'from' => $from->format('Y-m-d'),
                'to' => $to->toDateString(),
                'totals' => $totals,
            ],
        ]);
    }
}
