<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tache;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TacheApiController extends Controller
{
    private const STATUTS = ['valide', 'annule', 'reporte', 'refuse', 'paye'];

    private const PERIODS = ['jour', 'semaine', 'mois'];

    private const MODES_REGLEMENT = ['especes', 'cheque', 'virement', 'effet', 'carte', 'autre'];

    private const FILE_RULES = 'file|max:20480|mimes:jpg,jpeg,png,gif,webp,bmp,pdf,doc,docx,xls,xlsx,csv,txt';

    public function index(Request $request)
    {
        $request->validate([
            'period' => 'nullable|in:'.implode(',', self::PERIODS),
            'date' => 'nullable|date',
        ]);

        $period = $request->input('period', 'mois');
        $day = Carbon::parse($request->input('date', now()->toDateString()));

        [$from, $to] = match ($period) {
            'jour' => [$day->copy()->startOfDay(), $day->copy()->endOfDay()],
            'semaine' => [$day->copy()->startOfWeek(), $day->copy()->endOfWeek()],
            default => [$day->copy()->startOfMonth(), $day->copy()->endOfMonth()],
        };

        $taches = Tache::query()
            ->whereBetween('tache_date', [$from->toDateString(), $to->toDateString()])
            ->orderByDesc('tache_date')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => $taches->map(fn ($t) => $this->format($t))->values()->all(),
            'meta' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
                'total_montant' => round((float) $taches->sum('montant'), 2),
                'total_paye' => round((float) $taches->sum('montant_paye'), 2),
                'total_solde' => round((float) $taches->sum('solde'), 2),
                // Indépendants du filtre jour / semaine / mois : mois et année de la date choisie.
                'montant_mois' => $this->sumBetween('montant', $day->copy()->startOfMonth(), $day->copy()->endOfMonth()),
                'paye_mois' => $this->sumBetween('montant_paye', $day->copy()->startOfMonth(), $day->copy()->endOfMonth()),
                'solde_mois' => $this->sumBetween('solde', $day->copy()->startOfMonth(), $day->copy()->endOfMonth()),
                'solde_annee' => $this->sumBetween('solde', $day->copy()->startOfYear(), $day->copy()->endOfYear()),
            ],
        ]);
    }

    private function sumBetween(string $column, Carbon $from, Carbon $to): float
    {
        return round((float) Tache::query()
            ->whereBetween('tache_date', [$from->toDateString(), $to->toDateString()])
            ->sum($column), 2);
    }

    public function meta()
    {
        return response()->json([
            'next_ref' => $this->nextReference(),
            'date_raw' => now()->format('Y-m-d'),
            'statuts' => self::STATUTS,
        ]);
    }

    public function rappels()
    {
        $today = now()->startOfDay();
        $tomorrow = $today->copy()->addDay();

        $taches = Tache::query()
            ->whereBetween('date_execution', [$today->toDateString(), $tomorrow->toDateString()])
            ->where(fn ($q) => $q->whereNull('statut')->orWhereNotIn('statut', ['annule', 'refuse', 'paye']))
            ->orderBy('date_execution')
            ->orderBy('id')
            ->get();

        $items = $taches->map(fn ($t) => [
            ...$this->format($t),
            'etat' => $t->date_execution->isSameDay($today) ? 'aujourd_hui' : 'demain',
        ])->values()->all();

        return response()->json([
            'data' => $items,
            'meta' => ['count' => count($items)],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validated($request);
        $uploaded = $this->storeUploadedFiles($request);

        $tache = DB::transaction(fn () => Tache::create([
            ...$validated,
            'pieces_jointes' => $uploaded ?: null,
            'reference' => $this->nextReference(),
            'user_id' => $request->user()->id,
        ]));

        return response()->json(['data' => $this->format($tache)], 201);
    }

    public function update(Request $request, Tache $tache)
    {
        $validated = $this->validated($request);
        $existing = $tache->pieces_jointes ?? [];

        if ($request->boolean('keep_files_sent')) {
            $keepIds = collect($request->input('keep_files', []))->map(fn ($v) => (string) $v)->all();
            [$kept, $removed] = collect($existing)->partition(fn ($item) => in_array((string) ($item['id'] ?? ''), $keepIds, true));
            foreach ($removed as $old) {
                if (! empty($old['path'])) {
                    Storage::disk('public')->delete($old['path']);
                }
            }
            $existing = $kept->values()->all();
        }

        $uploaded = $this->storeUploadedFiles($request);
        $merged = array_values(array_merge($existing, $uploaded));

        $tache->update([
            ...$validated,
            'pieces_jointes' => $merged ?: null,
        ]);

        return response()->json(['data' => $this->format($tache->fresh())]);
    }

    public function uploadAttachments(Request $request, Tache $tache)
    {
        $request->validate([
            'files' => 'required|array|min:1',
            'files.*' => self::FILE_RULES,
        ]);

        $uploaded = $this->storeUploadedFiles($request);
        $merged = array_values(array_merge($tache->pieces_jointes ?? [], $uploaded));
        $tache->update(['pieces_jointes' => $merged ?: null]);

        return response()->json(['data' => $this->format($tache->fresh())]);
    }

    public function destroyAttachment(Tache $tache, string $attachment)
    {
        $existing = collect($tache->pieces_jointes ?? []);
        [$removed, $kept] = $existing->partition(fn ($item) => (string) ($item['id'] ?? '') === $attachment);

        foreach ($removed as $old) {
            if (! empty($old['path'])) {
                Storage::disk('public')->delete($old['path']);
            }
        }

        $remaining = $kept->values()->all();
        $tache->update(['pieces_jointes' => $remaining ?: null]);

        return response()->json(['data' => $this->format($tache->fresh())]);
    }

    public function updateStatut(Request $request, Tache $tache)
    {
        $validated = $request->validate([
            'statut' => 'nullable|in:'.implode(',', self::STATUTS),
        ]);
        $tache->update(['statut' => $validated['statut'] ?? null]);

        return response()->json(['data' => $this->format($tache->fresh())]);
    }

    public function addReglement(Request $request, Tache $tache)
    {
        $data = $request->validate([
            'date' => 'required|date',
            'montant' => 'required|numeric|min:0.01',
            'mode' => 'nullable|in:'.implode(',', self::MODES_REGLEMENT),
        ], [
            'montant.min' => 'Le montant doit être supérieur à 0.',
        ]);

        $tache = DB::transaction(function () use ($tache, $data) {
            $locked = Tache::query()->lockForUpdate()->findOrFail($tache->id);
            $reglements = $locked->reglements ?? [];

            // Tâche saisie avant les règlements : son montant payé devient le premier règlement.
            if (! $reglements && (float) $locked->montant_paye > 0) {
                $reglements[] = [
                    'id' => (string) Str::uuid(),
                    'date' => $locked->tache_date?->format('Y-m-d'),
                    'montant' => round((float) $locked->montant_paye, 2),
                    'mode' => null,
                ];
            }

            if (count($reglements) >= 100) {
                throw ValidationException::withMessages(['reglements' => 'Maximum 100 règlements par tâche.']);
            }

            $reglements[] = [
                'id' => (string) Str::uuid(),
                'date' => Carbon::parse($data['date'])->format('Y-m-d'),
                'montant' => round((float) $data['montant'], 2),
                'mode' => $data['mode'] ?? null,
            ];

            $paye = round(array_sum(array_column($reglements, 'montant')), 2);
            $locked->update([
                'reglements' => $reglements,
                'montant_paye' => $paye,
                'solde' => round((float) $locked->montant - $paye, 2),
            ]);

            return $locked;
        });

        return response()->json(['data' => $this->format($tache->fresh())], 201);
    }

    public function destroy(Tache $tache)
    {
        foreach ($tache->pieces_jointes ?? [] as $item) {
            if (! empty($item['path'])) {
                Storage::disk('public')->delete($item['path']);
            }
        }

        $tache->delete();

        return response()->json(['message' => 'Tâche supprimée']);
    }

    private function validated(Request $request): array
    {
        $validated = $request->validate([
            'tache_date' => 'required|date',
            'titre' => 'required|string|max:255',
            'description' => 'nullable|string|max:5000',
            'concerne' => 'nullable|string|max:255',
            'montant' => 'nullable|numeric|min:0',
            'montant_paye' => 'nullable|numeric|min:0',
            'solde' => 'nullable|numeric',
            'type' => 'nullable|string|max:100',
            'remarque' => 'nullable|string|max:2000',
            'date_execution' => 'nullable|date',
            'date_encaissement' => 'nullable|date',
            'files' => 'nullable|array',
            'files.*' => self::FILE_RULES,
            'keep_files' => 'nullable|array',
            'keep_files.*' => 'string',
            'reglements_json' => 'nullable|string|max:20000',
        ]);
        unset($validated['reglements_json']);

        unset($validated['files'], $validated['keep_files']);

        foreach (['montant', 'montant_paye', 'solde'] as $key) {
            $validated[$key] = round((float) ($validated[$key] ?? 0), 2);
        }

        // Envoyé en JSON (FormData ne sait pas transmettre une liste vide) ; absent = règlements inchangés.
        if ($request->has('reglements_json')) {
            $reglements = $this->validatedReglements($request->input('reglements_json'));
            $validated['reglements'] = $reglements ?: null;
            $validated['montant_paye'] = round(array_sum(array_column($reglements, 'montant')), 2);
        }

        return $validated;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function validatedReglements(?string $json): array
    {
        $items = json_decode($json ?: '[]', true);
        if (! is_array($items)) {
            throw ValidationException::withMessages(['reglements' => 'Règlements invalides.']);
        }

        Validator::make(['reglements' => $items], [
            'reglements' => 'array|max:100',
            'reglements.*.date' => 'nullable|date',
            'reglements.*.montant' => 'required|numeric|min:0',
            'reglements.*.mode' => 'nullable|in:'.implode(',', self::MODES_REGLEMENT),
        ], [
            'reglements.*.montant.required' => 'Chaque règlement doit avoir un montant.',
        ])->validate();

        return collect($items)
            ->map(fn (array $r) => [
                'id' => (string) ($r['id'] ?? Str::uuid()),
                'date' => $r['date'] ?? null,
                'montant' => round((float) $r['montant'], 2),
                'mode' => $r['mode'] ?? null,
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function storeUploadedFiles(Request $request): array
    {
        $files = $request->file('files', []);
        if ($files instanceof UploadedFile) {
            $files = [$files];
        }

        $stored = [];
        foreach ($files as $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }
            $path = $file->store('taches', 'public');
            $stored[] = [
                'id' => (string) Str::uuid(),
                'name' => $file->getClientOriginalName(),
                'path' => $path,
                'mime' => $file->getMimeType() ?: 'application/octet-stream',
                'size' => (int) $file->getSize(),
            ];
        }

        return $stored;
    }

    private function nextReference(): string
    {
        $last = Tache::query()->orderByDesc('id')->value('id') ?? 0;

        return 'TC-'.str_pad((string) ($last + 1), 4, '0', STR_PAD_LEFT);
    }

    private function format(Tache $t): array
    {
        $attachments = collect($t->pieces_jointes ?? [])->map(function (array $item) {
            $mime = (string) ($item['mime'] ?? '');
            $name = (string) ($item['name'] ?? 'document');
            $lower = mb_strtolower($name);

            return [
                'id' => (string) ($item['id'] ?? ''),
                'name' => $name,
                'mime' => $mime,
                'size' => (int) ($item['size'] ?? 0),
                'is_image' => str_starts_with($mime, 'image/') || preg_match('/\.(jpe?g|png|gif|webp|bmp)$/i', $lower) === 1,
                'is_pdf' => $mime === 'application/pdf' || str_ends_with($lower, '.pdf'),
                'url' => ! empty($item['path']) ? asset('storage/'.$item['path']) : null,
            ];
        })->filter(fn ($a) => ! empty($a['url']))->values()->all();

        return [
            'id' => $t->id,
            'reference' => $t->reference,
            'tache_date' => $t->tache_date?->format('d/m/Y'),
            'tache_date_raw' => $t->tache_date?->format('Y-m-d'),
            'titre' => $t->titre,
            'description' => $t->description,
            'concerne' => $t->concerne,
            'statut' => $t->statut,
            'montant' => round((float) $t->montant, 2),
            'montant_paye' => round((float) $t->montant_paye, 2),
            'reglements' => collect($t->reglements ?? [])->map(fn (array $r) => [
                'id' => (string) ($r['id'] ?? ''),
                'date' => $r['date'] ?? null,
                'date_fr' => ! empty($r['date']) ? Carbon::parse($r['date'])->format('d/m/Y') : null,
                'montant' => round((float) ($r['montant'] ?? 0), 2),
                'mode' => $r['mode'] ?? null,
            ])->values()->all(),
            'solde' => round((float) $t->solde, 2),
            'type' => $t->type,
            'remarque' => $t->remarque,
            'date_execution' => $t->date_execution?->format('d/m/Y'),
            'date_execution_raw' => $t->date_execution?->format('Y-m-d'),
            'date_encaissement' => $t->date_encaissement?->format('d/m/Y'),
            'date_encaissement_raw' => $t->date_encaissement?->format('Y-m-d'),
            'attachments' => $attachments,
        ];
    }
}
