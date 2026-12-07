<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientPayment;
use App\Models\ClientRelance;
use App\Models\Prospect;
use App\Models\PurchaseOrder;
use App\Models\SupplierPayment;
use Illuminate\Http\Request;

class ClientRelanceApiController extends Controller
{
    public function index(Request $request)
    {
        $search = mb_strtolower(trim((string) $request->input('search', '')));
        $etat = (string) $request->input('etat', '');
        $from = (string) $request->input('date_from', '');
        $to = (string) $request->input('date_to', '');
        $clientName = mb_strtolower(trim((string) $request->input('client', '')));
        $today = now()->toDateString();

        $soldes = $this->soldesParClient();

        $rows = ClientRelance::with(['client:id,name,phone,city', 'user:id,name'])
            ->when($search !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('client_name', 'like', "%{$search}%")
                ->orWhere('remarque', 'like', "%{$search}%")))
            ->when($clientName !== '', fn ($q) => $q->whereRaw('LOWER(TRIM(client_name)) = ?', [$clientName]))
            ->when(preg_match('/^\d{4}-\d{2}-\d{2}$/', $from), fn ($q) => $q->whereDate('date_appel', '>=', $from))
            ->when(preg_match('/^\d{4}-\d{2}-\d{2}$/', $to), fn ($q) => $q->whereDate('date_appel', '<=', $to))
            ->get()
            ->map(fn (ClientRelance $r) => $this->formatRelance($r, $soldes, $today))
            ->when($etat !== '', fn ($c) => $c->where('etat', $etat)->values())
            ->sort(function (array $a, array $b) {
                if ($a['etat_ordre'] !== $b['etat_ordre']) {
                    return $a['etat_ordre'] <=> $b['etat_ordre'];
                }
                $byRappel = strcmp($a['date_rappel_raw'] ?? '9999-12-31', $b['date_rappel_raw'] ?? '9999-12-31');
                if ($byRappel !== 0) {
                    return $byRappel;
                }

                return $b['date_appel_ts'] <=> $a['date_appel_ts'];
            })
            ->values();

        $all = ClientRelance::query()->get(['date_rappel']);
        $meta = [
            'total' => $all->count(),
            'en_retard' => $all->filter(fn ($r) => $r->date_rappel && $r->date_rappel->toDateString() < $today)->count(),
            'aujourd_hui' => $all->filter(fn ($r) => $r->date_rappel && $r->date_rappel->toDateString() === $today)->count(),
            'a_venir' => $all->filter(fn ($r) => $r->date_rappel && $r->date_rappel->toDateString() > $today)->count(),
            'sans_rappel' => $all->filter(fn ($r) => ! $r->date_rappel)->count(),
        ];

        return response()->json(['data' => $rows, 'meta' => $meta]);
    }

    public function meta()
    {
        // Listes importées de la Fiche Client uniquement.
        $soldes = $this->soldesParClient();

        $clients = Client::query()
            ->orderBy('name')
            ->get(['id', 'name', 'phone', 'city'])
            ->map(fn (Client $client) => [
                'client_id' => $client->id,
                'code' => $client->code,
                'name' => trim($client->name),
                'phone' => $client->phone,
                'city' => $client->city,
                'solde' => $soldes[self::normalizeName($client->name)] ?? 0,
            ])
            ->values();

        $nextId = ((int) ClientRelance::query()->max('id')) + 1;

        return response()->json([
            'data' => $clients,
            'next_code' => self::relanceCode($nextId),
        ]);
    }

    public function notifications(Request $request)
    {
        $today = now()->toDateString();
        $tomorrow = now()->addDay()->toDateString();
        $soldes = $this->soldesParClient();

        $relances = ClientRelance::with(['client:id,name,phone,city'])
            ->whereNotNull('date_rappel')
            ->whereDate('date_rappel', '<=', $today)
            ->orderBy('date_rappel')
            ->orderBy('id')
            ->get()
            ->map(function (ClientRelance $r) use ($soldes, $today) {
                $formatted = $this->formatRelance($r, $soldes, $today);

                return [
                    'id' => 'relance-'.$formatted['id'],
                    'type' => 'relance',
                    'client_name' => $formatted['client_name'],
                    'date_rappel' => $formatted['date_rappel'],
                    'date_rappel_raw' => $formatted['date_rappel_raw'],
                    'motif' => $formatted['motif'],
                    'motif_label' => $formatted['motif_label'],
                    'solde' => $formatted['solde'],
                    'etat' => $formatted['etat'],
                    'path' => '/clients/relance',
                ];
            });

        // J-1 : règlements client/fournisseur dont la date de décaissement est demain.
        // Clic cloche → tableau Règlements client (focus sur le règlement) pour changer le statut.
        $openStatuts = ['Inst', 'Report', 'Imp', ''];
        $clientDues = ClientPayment::query()
            ->with(['client:id,name'])
            ->whereNotNull('date_decaissement')
            ->whereDate('date_decaissement', $tomorrow)
            ->where(function ($q) use ($openStatuts) {
                $q->whereNull('statut')->orWhereIn('statut', $openStatuts);
            })
            ->orderBy('id')
            ->get()
            ->map(function (ClientPayment $p) {
                return [
                    'id' => 'reglement-client-'.$p->id,
                    'type' => 'reglement_client',
                    'payment_id' => $p->id,
                    'client_name' => $p->client?->name ?: ($p->client_name ?: 'Client'),
                    'reference' => $p->reference,
                    'montant' => number_format((float) $p->montant, 2, '.', ''),
                    'date_rappel' => optional($p->date_decaissement)->format('d/m/Y'),
                    'date_rappel_raw' => optional($p->date_decaissement)->toDateString(),
                    'motif_label' => 'Règlement client · échéance demain',
                    'etat' => 'j_moins_1',
                    'path' => '/clients/reglements-vente?focus='.$p->id,
                ];
            });

        $linkedClientIds = $clientDues->pluck('payment_id')->filter()->all();

        $supplierDues = SupplierPayment::query()
            ->with(['supplier:id,name'])
            ->whereNotNull('date_decaissement')
            ->whereDate('date_decaissement', $tomorrow)
            ->where(function ($q) use ($openStatuts) {
                $q->whereNull('statut')->orWhereIn('statut', $openStatuts);
            })
            ->orderBy('id')
            ->get()
            ->map(function (SupplierPayment $p) use ($linkedClientIds) {
                $linkedClient = ClientPayment::query()
                    ->where('endosse_supplier_payment_id', $p->id)
                    ->first(['id', 'reference', 'client_name', 'client_id']);

                // Endossé : on oriente vers le règlement client lié (évite les doublons déjà listés).
                if ($linkedClient) {
                    if (in_array($linkedClient->id, $linkedClientIds, true)) {
                        return null;
                    }

                    return [
                        'id' => 'reglement-client-'.$linkedClient->id,
                        'type' => 'reglement_client',
                        'payment_id' => $linkedClient->id,
                        'client_name' => $linkedClient->client_name ?: ($p->supplier?->name ?: 'Client'),
                        'reference' => $linkedClient->reference ?: $p->reference,
                        'montant' => number_format((float) $p->montant, 2, '.', ''),
                        'date_rappel' => optional($p->date_decaissement)->format('d/m/Y'),
                        'date_rappel_raw' => optional($p->date_decaissement)->toDateString(),
                        'motif_label' => 'Règlement client (endossé) · échéance demain',
                        'etat' => 'j_moins_1',
                        'path' => '/clients/reglements-vente?focus='.$linkedClient->id,
                    ];
                }

                return [
                    'id' => 'reglement-frns-'.$p->id,
                    'type' => 'reglement_fournisseur',
                    'payment_id' => $p->id,
                    'client_name' => $p->supplier?->name ?: 'Fournisseur',
                    'reference' => $p->reference,
                    'montant' => number_format((float) $p->montant, 2, '.', ''),
                    'date_rappel' => optional($p->date_decaissement)->format('d/m/Y'),
                    'date_rappel_raw' => optional($p->date_decaissement)->toDateString(),
                    'motif_label' => 'Règlement fournisseur · échéance demain',
                    'etat' => 'j_moins_1',
                    'path' => '/fournisseurs/reglements-achats?focus='.$p->id,
                ];
            })
            ->filter();

        // Demandes d'inscription reçues depuis le site (non traitées) → tableau Prospection.
        $prospects = collect();
        if ($request->user()?->hasPermission('nav.clients.prospection')) {
            $prospects = Prospect::query()
                ->where('status', Prospect::STATUS_PENDING)
                ->orderByDesc('created_at')
                ->limit(30)
                ->get()
                ->map(fn (Prospect $p) => [
                    'id' => 'prospect-'.$p->id,
                    'type' => 'prospect',
                    'client_name' => $p->name,
                    'reference' => $p->code,
                    'date_rappel' => optional($p->created_at)->format('d/m/Y'),
                    'motif_label' => "Demande d'inscription · ".(Prospect::TYPE_SHORT[$p->type] ?? $p->type).($p->city ? ' · '.$p->city : ''),
                    'etat' => 'nouveau',
                    'path' => '/clients/prospection',
                ]);
        }

        $rows = $prospects->concat($relances)->concat($clientDues)->concat($supplierDues)->values();
        $dueCount = $clientDues->count() + $supplierDues->count() + $prospects->count();

        return response()->json([
            'data' => $rows,
            'meta' => [
                'count' => $rows->count(),
                'due_count' => $dueCount,
                'blink' => $dueCount > 0,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validated($request);
        $validated['user_id'] = $request->user()->id;
        $validated['client_id'] = $this->resolveClientId($validated);

        $relance = ClientRelance::create($validated);

        return response()->json($this->formatRelance(
            $relance->load(['client:id,name,phone,city', 'user:id,name']),
            $this->soldesParClient(),
            now()->toDateString(),
        ), 201);
    }

    public function update(Request $request, ClientRelance $clientRelance)
    {
        $validated = $this->validated($request);
        $validated['client_id'] = $this->resolveClientId($validated);
        $clientRelance->update($validated);

        return response()->json($this->formatRelance(
            $clientRelance->fresh(['client:id,name,phone,city', 'user:id,name']),
            $this->soldesParClient(),
            now()->toDateString(),
        ));
    }

    public function destroy(ClientRelance $clientRelance)
    {
        $clientRelance->delete();

        return response()->json(['message' => 'Relance supprimée']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'client_id' => 'nullable|integer|exists:clients,id',
            'client_name' => 'required|string|max:255',
            'date_appel' => 'required|date',
            'remarque' => 'nullable|string|max:2000',
            'motif' => 'nullable|string|in:relance,imp,retard,recouv',
            'reponse' => 'nullable|string|max:2000',
            'date_rappel' => 'nullable|date',
        ]);
    }

    private function resolveClientId(array $validated): ?int
    {
        if (! empty($validated['client_id'])) {
            return (int) $validated['client_id'];
        }

        $key = self::normalizeName($validated['client_name'] ?? '');

        return Client::query()
            ->get(['id', 'name'])
            ->first(fn ($c) => self::normalizeName($c->name) === $key)
            ?->id;
    }

    /**
     * Soldes "Balance Fournisseur" détaillée par client livré :
     * même calcul que /purchase-orders/balance-clients, agrégé tous fournisseurs.
     *
     * @return array<string, float> clé = nom normalisé, valeur = solde
     */
    private function soldesParClient(): array
    {
        $orders = PurchaseOrder::query()
            ->with('paymentAllocations')
            ->where('status', '!=', 'annule')
            ->whereNotNull('client_livre')
            ->where('client_livre', '!=', '')
            ->get();

        $grouped = [];
        foreach ($orders as $order) {
            $key = self::normalizeName((string) $order->client_livre);
            if ($key === '') {
                continue;
            }

            $grouped[$key] ??= ['montant' => 0.0, 'montant_paye' => 0.0];

            $allocations = $order->paymentAllocations;
            $paid = $allocations->isNotEmpty()
                ? round((float) $allocations->sum('amount'), 2)
                : round((float) ($order->montant_paye ?? 0), 2);

            $grouped[$key]['montant'] += (float) $order->total_ttc;
            $grouped[$key]['montant_paye'] += $paid;
        }

        $soldes = [];
        foreach ($grouped as $key => $item) {
            $soldes[$key] = round(max(round($item['montant'], 2) - round($item['montant_paye'], 2), 0), 2);
        }

        return $soldes;
    }

    private function formatRelance(ClientRelance $r, array $soldes, string $today): array
    {
        $key = self::normalizeName($r->client_name);
        $rappel = $r->date_rappel?->toDateString();

        [$etat, $ordre] = match (true) {
            $rappel === null => ['sans_rappel', 3],
            $rappel < $today => ['en_retard', 0],
            $rappel === $today => ['aujourd_hui', 1],
            default => ['a_venir', 2],
        };

        return [
            'id' => $r->id,
            'code' => self::relanceCode((int) $r->id),
            'client_id' => $r->client_id,
            'client_name' => $r->client_name,
            'phone' => $r->client?->phone,
            'city' => $r->client?->city,
            'date_appel' => $r->date_appel?->format('d/m/Y'),
            'date_appel_raw' => $r->date_appel?->toDateString(),
            'date_appel_ts' => $r->date_appel?->timestamp ?? 0,
            'remarque' => $r->remarque,
            'motif' => $r->motif,
            'motif_label' => self::motifLabel($r->motif),
            'reponse' => $r->reponse,
            'date_rappel' => $rappel ? \Carbon\Carbon::parse($rappel)->format('d/m/Y') : null,
            'date_rappel_raw' => $rappel,
            'solde' => $soldes[$key] ?? null,
            'etat' => $etat,
            'etat_ordre' => $ordre,
            'appele_par' => $r->user?->name,
        ];
    }

    private static function relanceCode(int $id): string
    {
        return 'RL'.str_pad((string) $id, 4, '0', STR_PAD_LEFT);
    }

    private static function motifLabel(?string $motif): ?string
    {
        return match ($motif) {
            'relance' => 'Relance',
            'imp' => 'Imp',
            'retard' => 'Retard',
            'recouv' => 'Recouv',
            default => null,
        };
    }

    private static function normalizeName(string $name): string
    {
        return mb_strtolower(trim((string) preg_replace('/\s+/u', ' ', $name)));
    }
}
