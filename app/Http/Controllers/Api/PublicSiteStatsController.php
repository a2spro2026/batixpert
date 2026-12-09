<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteDailyStat;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

/** Compteurs publics du site vitrine (visites / clics). */
class PublicSiteStatsController extends Controller
{
    private const EVENTS = [
        'visit' => 'visits',
        'pageview' => 'pageviews',
        'contact' => 'contact_clicks',
        'espace_pro' => 'espace_pro_clicks',
    ];

    public function hit(Request $request)
    {
        if ($this->isStaffRequest($request)) {
            return response()->json(['ok' => true, 'skipped' => true]);
        }

        $validated = $request->validate([
            'event' => 'required|in:'.implode(',', array_keys(self::EVENTS)),
        ]);

        SiteDailyStat::bump(self::EVENTS[$validated['event']]);

        return response()->json(['ok' => true], 201);
    }

    /** Compte ERP (hors portail client) : ne jamais incrémenter les stats. */
    private function isStaffRequest(Request $request): bool
    {
        $bearer = $request->bearerToken();
        if (! $bearer) {
            return false;
        }

        $accessToken = PersonalAccessToken::findToken($bearer);
        $user = $accessToken?->tokenable;
        if (! $user) {
            return false;
        }

        return ! (bool) ($user->is_client_portal ?? false);
    }
}
