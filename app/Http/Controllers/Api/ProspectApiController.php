<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Prospect;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProspectApiController extends Controller
{
    public function index(Request $request)
    {
        $statut = (string) $request->input('statut', '');
        $type = (string) $request->input('type', '');
        $search = trim((string) $request->input('search', ''));

        $rows = Prospect::query()
            ->when(in_array($statut, [Prospect::STATUS_PENDING, Prospect::STATUS_REFUSED, Prospect::STATUS_VALIDATED], true),
                fn ($q) => $q->where('status', $statut))
            ->when(array_key_exists($type, Prospect::TYPES), fn ($q) => $q->where('type', $type))
            ->when($search !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$search}%")
                ->orWhere('city', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Prospect $p) => $this->format($p))
            ->values();

        $counts = Prospect::query()->selectRaw('status, COUNT(*) as n')->groupBy('status')->pluck('n', 'status');

        return response()->json([
            'data' => $rows,
            'meta' => [
                'total' => (int) $counts->sum(),
                'en_attente' => (int) ($counts[Prospect::STATUS_PENDING] ?? 0),
                'refuse' => (int) ($counts[Prospect::STATUS_REFUSED] ?? 0),
                'valide' => (int) ($counts[Prospect::STATUS_VALIDATED] ?? 0),
            ],
        ]);
    }

    /** Valider : crée la fiche dans Fiche Client (ou rattache à la fiche existante au même téléphone). */
    public function valider(Request $request, Prospect $prospect)
    {
        if ($prospect->status === Prospect::STATUS_VALIDATED) {
            return response()->json(['message' => 'Cette demande est déjà validée.', 'data' => $this->format($prospect)], 422);
        }

        $linkedExisting = false;

        DB::transaction(function () use ($prospect, $request, &$linkedExisting) {
            $client = null;
            $phone = Client::normalizePhone($prospect->phone);
            if ($phone !== '') {
                $client = Client::query()->get(['id', 'phone'])
                    ->first(fn (Client $c) => Client::normalizePhone($c->phone) === $phone);
            }

            if ($client) {
                $linkedExisting = true;
            } else {
                $client = Client::create([
                    'name' => $prospect->name,
                    'phone' => $prospect->phone,
                    'email' => $prospect->email,
                    'city' => $prospect->city,
                    'status' => 'actif',
                    'notes' => trim(implode(' · ', array_filter([
                        'Prospection '.$prospect->code,
                        'Profil : '.(Prospect::TYPES[$prospect->type] ?? $prospect->type),
                        $prospect->role ? 'Statut : '.(Prospect::ROLES[$prospect->role] ?? $prospect->role) : null,
                        $prospect->message ? 'Message : '.$prospect->message : null,
                    ]))),
                ]);
            }

            $prospect->update([
                'status' => Prospect::STATUS_VALIDATED,
                'client_id' => $client->id,
                'handled_by' => $request->user()->id,
                'handled_at' => now(),
            ]);
        });

        return response()->json([
            'message' => $linkedExisting
                ? 'Demande validée : rattachée à la fiche client existante (même téléphone).'
                : 'Demande validée : la fiche client a été créée.',
            'data' => $this->format($prospect->fresh()),
        ]);
    }

    public function refuser(Request $request, Prospect $prospect)
    {
        if ($prospect->status === Prospect::STATUS_VALIDATED) {
            return response()->json(['message' => 'Une demande déjà validée ne peut plus être refusée.'], 422);
        }

        $prospect->update([
            'status' => Prospect::STATUS_REFUSED,
            'handled_by' => $request->user()->id,
            'handled_at' => now(),
        ]);

        return response()->json(['message' => 'Demande refusée.', 'data' => $this->format($prospect->fresh())]);
    }

    public function reactiver(Request $request, Prospect $prospect)
    {
        if ($prospect->status !== Prospect::STATUS_REFUSED) {
            return response()->json(['message' => 'Seule une demande refusée peut être réactivée.'], 422);
        }

        $prospect->update([
            'status' => Prospect::STATUS_PENDING,
            'handled_by' => $request->user()->id,
            'handled_at' => now(),
        ]);

        return response()->json(['message' => 'Demande réactivée.', 'data' => $this->format($prospect->fresh())]);
    }

    private function format(Prospect $p): array
    {
        return [
            'id' => $p->id,
            'code' => $p->code,
            'date' => $p->created_at?->format('d/m/Y'),
            'date_raw' => $p->created_at?->format('Y-m-d'),
            'name' => $p->name,
            'type' => $p->type,
            'type_label' => Prospect::TYPES[$p->type] ?? $p->type,
            'type_short' => Prospect::TYPE_SHORT[$p->type] ?? $p->type,
            'role' => $p->role,
            'role_label' => $p->role ? (Prospect::ROLES[$p->role] ?? $p->role) : null,
            'city' => $p->city,
            'phone' => $p->phone,
            'email' => $p->email,
            'message' => $p->message,
            'status' => $p->status,
            'client_id' => $p->client_id,
        ];
    }
}
