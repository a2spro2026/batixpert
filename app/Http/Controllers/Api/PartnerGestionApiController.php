<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Support\AuthorizationMenu;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Gestion indépendante du partenaire (achats, ventes, stock).
 * Chaque requête est limitée au partenaire connecté.
 */
class PartnerGestionApiController extends Controller
{
    private const BANK_MODES = ['cheque', 'effet', 'virement'];

    private const MODES = ['especes', ...self::BANK_MODES, 'versement'];

    private const BANK_RULES = [
        'numero_piece' => 'nullable|string|max:50',
        'banque' => 'nullable|string|max:100',
        'tire' => 'nullable|string|max:150',
        'date_echeance' => 'nullable|date|after_or_equal:2000-01-01|before_or_equal:2100-12-31',
    ];

    private const PREFIXES = [
        'partner_operations' => ['achat' => 'AC', 'vente' => 'VE'],
        'partner_reglements' => ['achat' => 'RA', 'vente' => 'RV'],
    ];

    private const DATE_RULE = 'required|date|after_or_equal:2000-01-01|before_or_equal:2100-12-31';

    public function operations(Request $request, string $flow)
    {
        $client = $this->partner($request, "gestion.{$flow}.etat");
        $type = $this->type($flow);
        $year = $this->year($request);

        $orders = $this->owned('partner_operations', $client, $type)
            ->when($year, fn ($q) => $q->whereYear('date', $year))
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->get();
        $ids = $orders->pluck('id');

        $items = DB::table('partner_operation_items as i')
            ->join('partner_products as p', 'p.id', '=', 'i.partner_product_id')
            ->whereIn('i.partner_operation_id', $ids)
            ->orderBy('i.id')
            ->get(['i.*', 'p.reference', 'p.designation'])
            ->groupBy('partner_operation_id');
        $payments = $this->owned('partner_reglements', $client, $type)
            ->whereIn('partner_operation_id', $ids)
            ->orderBy('date')
            ->orderBy('id')
            ->get()
            ->groupBy('partner_operation_id');

        $rows = $orders->map(function ($o) use ($items, $payments, $type) {
            $lines = $items->get($o->id, collect());
            $paidLines = $payments->get($o->id, collect());
            $paid = round((float) $paidLines->sum('montant'), 2);

            return [
                'id' => (int) $o->id,
                'reference' => $this->reference('partner_operations', $type, (int) $o->numero),
                'numero_bon' => $o->reference,
                'date' => $o->date,
                'tiers' => $o->tiers,
                'quantite' => round((float) $lines->sum('quantite'), 3),
                'montant' => (float) $o->montant,
                'paye' => $paid,
                'solde' => round((float) $o->montant - $paid, 2),
                'items' => $lines->map(fn ($l) => [
                    'reference' => $l->reference ?? '',
                    'designation' => $l->designation,
                    'quantite' => (float) $l->quantite,
                    'prix_unitaire' => (float) $l->prix_unitaire,
                    'sous_total' => (float) $l->sous_total,
                ])->values(),
                'reglements' => $paidLines->map(fn ($r) => $this->formatReglement($r))->values(),
            ];
        });

        return response()->json([
            'data' => $rows,
            'meta' => [
                ...$this->meta($client, $type),
                'next_reference' => $this->reference('partner_operations', $type, $this->nextNumero('partner_operations', $client, $type)),
                'next_payment' => $this->reference('partner_reglements', $type, $this->nextNumero('partner_reglements', $client, $type)),
                'products' => $this->owned('partner_products', $client)->orderBy('designation')->get(['reference', 'designation']),
            ],
        ]);
    }

    public function storeOperation(Request $request, string $flow)
    {
        $client = $this->partner($request, "gestion.{$flow}.etat", 'saisir');
        $this->saveOperation($request, $client, $this->type($flow));

        return response()->json(['message' => 'Enregistré.'], 201);
    }

    public function updateOperation(Request $request, string $flow, int $id)
    {
        $client = $this->partner($request, "gestion.{$flow}.etat", 'saisir');
        $this->saveOperation($request, $client, $this->type($flow), $id);

        return response()->json(['message' => 'Modifié.']);
    }

    public function destroyOperation(Request $request, string $flow, int $id)
    {
        $client = $this->partner($request, "gestion.{$flow}.etat", 'supprimer');

        $this->locked($client, function () use ($client, $flow, $id) {
            $this->order($client, $this->type($flow), $id);
            if ($this->owned('partner_reglements', $client)->where('partner_operation_id', $id)->exists()) {
                $this->fail('reference', 'Ce bon a des règlements. Supprimez-les d’abord.');
            }
            $products = DB::table('partner_operation_items')->where('partner_operation_id', $id)->pluck('partner_product_id')->all();
            $this->owned('partner_operations', $client)->where('id', $id)->delete();
            $this->pruneProducts($client, $products);
        });

        return response()->json(['message' => 'Supprimé.']);
    }

    /** Un ou plusieurs règlements saisis depuis le bon. */
    public function payOperation(Request $request, string $flow, int $id)
    {
        $client = $this->partner($request, "gestion.{$flow}.reglements", 'saisir');
        $type = $this->type($flow);
        $data = $request->validate([
            'reglements' => 'required|array|min:1|max:50',
            'reglements.*.date' => self::DATE_RULE,
            'reglements.*.montant' => 'required|numeric|min:0.01|max:9999999999',
            'reglements.*.mode' => 'required|in:'.implode(',', self::MODES),
            'reglements.*.remarque' => 'nullable|string|max:500',
            ...collect(self::BANK_RULES)->mapWithKeys(fn ($rule, $field) => ["reglements.*.{$field}" => $rule])->all(),
        ], [...$this->messages(), 'reglements.*.date_echeance.*' => 'Date d’échéance invalide.', 'reglements.*.montant.*' => 'Chaque règlement doit avoir un montant supérieur à 0.', 'reglements.*.date.*' => 'Date invalide.']);

        $this->locked($client, function () use ($client, $type, $id, $data) {
            $order = $this->order($client, $type, $id);
            $adding = array_sum(array_map(fn ($r) => round((float) $r['montant'], 2), $data['reglements']));
            $this->assertWithinBalance($order, $adding);

            foreach ($data['reglements'] as $r) {
                $this->insert($client, 'partner_reglements', $type, [
                    'partner_operation_id' => $order->id,
                    'date' => Carbon::parse($r['date'])->toDateString(),
                    'tiers' => $order->tiers,
                    'montant' => round((float) $r['montant'], 2),
                    'mode' => $r['mode'],
                    ...$this->bankData($r),
                    'remarque' => $r['remarque'] ?? null,
                ]);
            }
        });

        return response()->json(['message' => 'Règlement enregistré.'], 201);
    }

    public function reglements(Request $request, string $flow)
    {
        $client = $this->partner($request, "gestion.{$flow}.reglements");
        $type = $this->type($flow);
        $year = $this->year($request);

        $rows = $this->owned('partner_reglements', $client, $type)
            ->leftJoin('partner_operations as o', 'o.id', '=', 'partner_reglements.partner_operation_id')
            ->when($year, fn ($q) => $q->whereYear('partner_reglements.date', $year))
            ->orderByDesc('partner_reglements.date')
            ->orderByDesc('partner_reglements.id')
            ->get(['partner_reglements.*', 'o.numero as bon_numero', 'o.reference as bon'])
            ->map(fn ($r) => [...$this->formatReglement($r), 'bon' => $r->bon_numero ? $this->orderLabel($type, (int) $r->bon_numero, $r->bon) : null]);

        return response()->json(['data' => $rows, 'meta' => $this->meta($client, $type)]);
    }

    public function updateReglement(Request $request, string $flow, int $id)
    {
        $client = $this->partner($request, "gestion.{$flow}.reglements", 'saisir');
        $type = $this->type($flow);
        $this->locked($client, function () use ($request, $client, $type, $id) {
            $query = $this->owned('partner_reglements', $client, $type)->where('id', $id);
            $current = $query->first();
            abort_unless($current, 404);
            $query->update([...$this->reglementData($request, $client, $type, $current), 'updated_at' => now()]);
        });

        return response()->json(['message' => 'Modifié.']);
    }

    public function destroyReglement(Request $request, string $flow, int $id)
    {
        $client = $this->partner($request, "gestion.{$flow}.reglements", 'supprimer');
        abort_unless($this->owned('partner_reglements', $client, $this->type($flow))->where('id', $id)->delete(), 404);

        return response()->json(['message' => 'Supprimé.']);
    }

    public function balance(Request $request, string $flow)
    {
        $client = $this->partner($request, "gestion.{$flow}.balance");
        $type = $this->type($flow);
        $year = $this->year($request);

        $lines = [];
        foreach (['partner_operations' => 'total', 'partner_reglements' => 'paye'] as $table => $field) {
            $sums = $this->owned($table, $client, $type)
                ->when($year, fn ($q) => $q->whereYear('date', $year))
                ->selectRaw('tiers, SUM(montant) as somme')
                ->groupBy('tiers')
                ->get();
            foreach ($sums as $sum) {
                $key = $this->key($sum->tiers);
                $lines[$key] ??= ['tiers' => $sum->tiers, 'total' => 0.0, 'paye' => 0.0];
                $lines[$key][$field] += (float) $sum->somme;
            }
        }
        ksort($lines);

        return response()->json([
            'data' => array_values(array_map(fn ($l) => [
                'tiers' => $l['tiers'],
                'total' => round($l['total'], 2),
                'paye' => round($l['paye'], 2),
                'solde' => round($l['total'] - $l['paye'], 2),
            ], $lines)),
            'meta' => ['years' => $this->years($client, $type)],
        ]);
    }

    /** Stock par article : quantités achetées − quantités vendues. */
    public function stock(Request $request)
    {
        $client = $this->partner($request, 'gestion.stock');

        $rows = DB::table('partner_operation_items as i')
            ->join('partner_operations as o', 'o.id', '=', 'i.partner_operation_id')
            ->join('partner_products as p', 'p.id', '=', 'i.partner_product_id')
            ->where('o.client_id', $client->id)
            ->groupBy('p.id', 'p.designation')
            ->orderBy('p.designation')
            ->selectRaw("p.id, p.designation, SUM(CASE WHEN o.type = 'achat' THEN i.quantite ELSE 0 END) as achat, SUM(CASE WHEN o.type = 'vente' THEN i.quantite ELSE 0 END) as vente")
            ->get()
            ->map(fn ($r) => [
                'id' => (int) $r->id,
                'designation' => $r->designation,
                'achat' => round((float) $r->achat, 3),
                'vente' => round((float) $r->vente, 3),
                'stock' => round((float) $r->achat - (float) $r->vente, 3),
            ]);

        return response()->json(['data' => $rows, 'meta' => (object) []]);
    }

    private function saveOperation(Request $request, Client $client, string $type, ?int $id = null): void
    {
        $data = $request->validate([
            'date' => self::DATE_RULE,
            'numero_bon' => 'nullable|string|max:50',
            'tiers' => 'required|string|max:150',
            'items' => 'required|array|min:1|max:100',
            'items.*.reference' => 'nullable|string|max:60',
            'items.*.designation' => 'required|string|max:150',
            'items.*.quantite' => 'required|numeric|min:0.001|max:9999999',
            'items.*.prix_unitaire' => 'required|numeric|min:0|max:9999999',
        ], [
            ...$this->messages(),
            'items.*.designation.required' => 'Chaque ligne doit avoir une désignation.',
            'items.*.quantite.*' => 'Chaque ligne doit avoir une quantité supérieure à 0.',
            'items.*.prix_unitaire.*' => 'Prix unitaire invalide.',
        ]);

        $this->locked($client, function () use ($data, $client, $type, $id) {
            $existing = $id ? $this->order($client, $type, $id) : null;
            $tiers = $this->canonicalTiers($client, $type, $data['tiers']);
            $numeroBon = $this->squash($data['numero_bon'] ?? '');
            if ($numeroBon !== '' && $this->owned('partner_operations', $client, $type)
                ->where('tiers', $tiers)->where('reference', $numeroBon)
                ->when($id, fn ($q) => $q->where('id', '!=', $id))->exists()) {
                $this->fail('numero_bon', "Le numéro {$numeroBon} existe déjà pour {$tiers}.");
            }

            // Produits créés par ce seul bon : on peut y corriger une faute de frappe.
            $previous = $existing ? DB::table('partner_operation_items')->where('partner_operation_id', $id)->pluck('partner_product_id')->all() : [];
            $editable = array_values(array_diff($previous, DB::table('partner_operation_items')
                ->whereIn('partner_product_id', $previous)->where('partner_operation_id', '!=', $id)
                ->pluck('partner_product_id')->all()));

            $lines = [];
            foreach ($data['items'] as $item) {
                $qty = round((float) $item['quantite'], 3);
                $price = round((float) $item['prix_unitaire'], 2);
                $lines[] = [
                    'partner_product_id' => $productId = $this->resolveProduct($client, $this->squash($item['reference'] ?? ''), $this->clean($item['designation'], 'designation'), $editable),
                    'quantite' => $qty,
                    'prix_unitaire' => $price,
                    'sous_total' => round($qty * $price, 2),
                ];
                $editable = array_diff($editable, [$productId]);
            }
            $total = round(array_sum(array_column($lines, 'sous_total')), 2);
            if ($total > 9999999999) {
                $this->fail('montant', 'Montant trop élevé.');
            }

            $values = [
                // La colonne reference garde le N° BA / N° BV saisi ; AC001 / VE001 vient de numero.
                'reference' => $numeroBon,
                'date' => Carbon::parse($data['date'])->toDateString(),
                'tiers' => $tiers,
                'montant' => $total,
            ];

            if ($existing) {
                $paid = $this->paidFor($id);
                if ($total < $paid) {
                    $this->fail('montant', 'Le total du bon ne peut pas être inférieur au montant déjà payé ('.number_format($paid, 2, '.', ' ').').');
                }
                DB::table('partner_operation_items')->where('partner_operation_id', $id)->delete();
                $this->owned('partner_operations', $client)->where('id', $id)->update([...$values, 'updated_at' => now()]);
                $this->owned('partner_reglements', $client)->where('partner_operation_id', $id)->update(['tiers' => $values['tiers']]);
            } else {
                $id = $this->insert($client, 'partner_operations', $type, $values);
            }

            DB::table('partner_operation_items')->insert(array_map(fn ($l) => [...$l, 'partner_operation_id' => $id], $lines));
            $this->pruneProducts($client, $previous);
        });
    }

    /** Retrouve le produit par sa référence, sinon par sa désignation, sinon le crée. */
    private function resolveProduct(Client $client, string $reference, string $designation, array $editable = []): int
    {
        $products = $this->owned('partner_products', $client)->get(['id', 'reference', 'designation']);
        $byRef = $reference === '' ? null : $products->first(fn ($p) => $p->reference && $this->key($p->reference) === $this->key($reference));
        $byName = $products->first(fn ($p) => $this->key($p->designation) === $this->key($designation));

        $fix = $byRef && ! $byName ? $byRef : ($byName && ! $byRef && $reference !== '' && $byName->reference ? $byName : null);
        if ($fix && in_array($fix->id, $editable)) {
            DB::table('partner_products')->where('id', $fix->id)->update(['reference' => $reference, 'designation' => $designation, 'updated_at' => now()]);

            return (int) $fix->id;
        }

        if ($byRef) {
            if ((int) $byRef->id !== (int) $byName?->id) {
                $this->fail('items', "La référence {$reference} correspond déjà à « {$byRef->designation} ».");
            }

            return (int) $byRef->id;
        }
        if ($byName) {
            if ($reference !== '') {
                if ($byName->reference) {
                    $this->fail('items', "« {$byName->designation} » a déjà la référence {$byName->reference}.");
                }
                DB::table('partner_products')->where('id', $byName->id)->update(['reference' => $reference, 'updated_at' => now()]);
            }

            return (int) $byName->id;
        }

        return (int) DB::table('partner_products')->insertGetId([
            'client_id' => $client->id,
            'reference' => $reference !== '' ? $reference : null,
            'designation' => $designation,
            'stock_initial' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /** Retire du stock les produits devenus vides (ex. faute de frappe corrigée). */
    private function pruneProducts(Client $client, array $ids): void
    {
        foreach (array_unique($ids) as $id) {
            if (! DB::table('partner_operation_items')->where('partner_product_id', $id)->exists()) {
                $this->owned('partner_products', $client)->where('id', $id)->delete();
            }
        }
    }

    /** Un règlement reste rattaché au bon depuis lequel il a été payé. */
    private function reglementData(Request $request, Client $client, string $type, object $current): array
    {
        $data = $request->validate([
            'date' => self::DATE_RULE,
            'montant' => 'required|numeric|min:0.01|max:9999999999',
            'mode' => 'required|in:'.implode(',', self::MODES),
            'remarque' => 'nullable|string|max:500',
            ...self::BANK_RULES,
        ], [...$this->messages(), 'date_echeance.*' => 'Date d’échéance invalide.']);

        $amount = round((float) $data['montant'], 2);
        if ($current->partner_operation_id) {
            $this->assertWithinBalance($this->order($client, $type, (int) $current->partner_operation_id), $amount, (int) $current->id);
        }

        return [
            'date' => Carbon::parse($data['date'])->toDateString(),
            'montant' => $amount,
            'mode' => $data['mode'],
            ...$this->bankData($data),
            'remarque' => $data['remarque'] ?? null,
        ];
    }

    /** Espèces et versement n'ont pas de détails bancaires. */
    private function bankData(array $data): array
    {
        $bank = in_array($data['mode'], self::BANK_MODES, true);
        $values = [];
        foreach (array_keys(self::BANK_RULES) as $field) {
            $value = $bank ? $this->squash($data[$field] ?? '') : '';
            $values[$field] = $value !== '' ? $value : null;
        }
        if ($values['date_echeance']) {
            $values['date_echeance'] = Carbon::parse($values['date_echeance'])->toDateString();
        }

        return $values;
    }

    private function formatReglement(object $r): array
    {
        return [
            'id' => (int) $r->id,
            'reference' => $r->reference,
            'order_id' => $r->partner_operation_id ? (int) $r->partner_operation_id : null,
            'date' => $r->date,
            'tiers' => $r->tiers,
            'montant' => (float) $r->montant,
            'mode' => $r->mode,
            'numero_piece' => $r->numero_piece ?? '',
            'banque' => $r->banque ?? '',
            'tire' => $r->tire ?? '',
            'date_echeance' => $r->date_echeance ?? '',
            'remarque' => $r->remarque,
        ];
    }

    private function order(Client $client, string $type, int $id): object
    {
        $order = $this->owned('partner_operations', $client, $type)->where('id', $id)->first();
        abort_unless($order, 404);

        return $order;
    }

    private function paidFor(int $orderId, ?int $except = null): float
    {
        return round((float) DB::table('partner_reglements')
            ->where('partner_operation_id', $orderId)
            ->when($except, fn ($q) => $q->where('id', '!=', $except))
            ->sum('montant'), 2);
    }

    private function assertWithinBalance(object $order, float $amount, ?int $except = null): void
    {
        $left = round((float) $order->montant - $this->paidFor((int) $order->id, $except), 2);
        if (round($amount, 2) > $left) {
            $this->fail('montant', 'Le règlement dépasse le reste à payer du bon '.$this->reference('partner_operations', $order->type, (int) $order->numero).' ('.number_format($left, 2, '.', ' ').').');
        }
    }

    private function partner(Request $request, string $perm, string $action = 'voir'): Client
    {
        $client = $request->user();
        if (! $client instanceof Client
            || ! $client->portal_enabled
            || ! $client->portalAllows($perm)
            || ! $client->portalAllows(AuthorizationMenu::actionSlug($perm, $action))) {
            abort(403, 'Accès non autorisé.');
        }

        return $client;
    }

    private function type(string $flow): string
    {
        return $flow === 'achats' ? 'achat' : 'vente';
    }

    private function owned(string $table, Client $client, ?string $type = null): Builder
    {
        return DB::table($table)
            ->where("{$table}.client_id", $client->id)
            ->when($type, fn ($q) => $q->where("{$table}.type", $type));
    }

    private function year(Request $request): ?int
    {
        $year = (int) $request->input('year');

        return $year >= 2000 && $year <= 2100 ? $year : null;
    }

    /** Sérialise les écritures d'un même partenaire (numérotation, doublons, soldes). */
    private function locked(Client $client, callable $work): mixed
    {
        return DB::transaction(function () use ($client, $work) {
            DB::table('clients')->where('id', $client->id)->lockForUpdate()->first(['id']);

            return $work();
        });
    }

    private function insert(Client $client, string $table, string $type, array $values): int
    {
        $numero = $this->nextNumero($table, $client, $type);

        return (int) DB::table($table)->insertGetId([
            'reference' => $this->reference($table, $type, $numero),
            ...$values,
            'client_id' => $client->id,
            'type' => $type,
            'numero' => $numero,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function nextNumero(string $table, Client $client, string $type): int
    {
        return (int) $this->owned($table, $client, $type)->max('numero') + 1;
    }

    private function reference(string $table, string $type, int $numero): string
    {
        if ($table === 'partner_operations') {
            return self::PREFIXES[$table][$type].str_pad((string) $numero, 3, '0', STR_PAD_LEFT);
        }

        return self::PREFIXES[$table][$type].'-'.str_pad((string) $numero, 4, '0', STR_PAD_LEFT);
    }

    private function orderLabel(string $type, int $numero, ?string $numeroBon): string
    {
        return implode(' / ', array_filter([$this->reference('partner_operations', $type, $numero), $numeroBon], fn ($v) => (string) $v !== ''));
    }

    private function messages(): array
    {
        return [
            'required' => 'Tous les champs obligatoires doivent être remplis.',
            'date' => 'Date invalide.',
            'date.required' => 'La date est obligatoire.',
            'montant.*' => 'Le montant doit être supérieur à 0.',
            'max.string' => 'Texte trop long.',
        ];
    }

    /** Reprend l'orthographe déjà utilisée pour regrouper la balance. */
    private function canonicalTiers(Client $client, string $type, string $tiers): string
    {
        $tiers = $this->clean($tiers, 'tiers');

        return $this->tiersList($client, $type)[$this->key($tiers)] ?? $tiers;
    }

    private function tiersList(Client $client, string $type): array
    {
        $list = [];
        foreach (['partner_operations', 'partner_reglements'] as $table) {
            foreach ($this->owned($table, $client, $type)->distinct()->pluck('tiers') as $name) {
                $list[$this->key($name)] ??= $name;
            }
        }
        ksort($list);

        return $list;
    }

    private function years(Client $client, string $type): array
    {
        $years = [(int) now()->year];
        foreach (['partner_operations', 'partner_reglements'] as $table) {
            $years = [...$years, ...$this->owned($table, $client, $type)->selectRaw('DISTINCT YEAR(date) as y')->pluck('y')->map(fn ($y) => (int) $y)->all()];
        }
        $years = array_values(array_unique($years));
        rsort($years);

        return $years;
    }

    private function meta(Client $client, string $type): array
    {
        return [
            'tiers' => array_values($this->tiersList($client, $type)),
            'years' => $this->years($client, $type),
        ];
    }

    private function squash(?string $value): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', (string) $value));
    }

    private function clean(string $value, string $field): string
    {
        $value = $this->squash($value);

        return $value !== '' ? $value : $this->fail($field, 'Tous les champs obligatoires doivent être remplis.');
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }

    private function key(string $value): string
    {
        return mb_strtolower(Str::ascii($value) ?: $value);
    }
}
