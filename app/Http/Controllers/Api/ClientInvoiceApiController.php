<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientInvoice;
use App\Models\Payment;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ClientInvoiceApiController extends Controller
{
    private const DEPOTS = ['depot_a', 'depot_b', 'depot_c'];

    private const STATUTS = ['rev', 'entr', 'promo', 'autre'];

    public function index(Request $request)
    {
        $mois = (string) $request->input('mois', '');
        $depot = $request->input('depot');

        $query = ClientInvoice::query()
            ->with(['client', 'items', 'payments'])
            ->when($depot, fn ($q, $d) => $q->where('depot', $d))
            ->when(preg_match('/^\d{4}-\d{2}$/', $mois), function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('invoice_date', $year)->whereMonth('invoice_date', $month);
            })
            ->latest('invoice_date')
            ->latest('id');

        $rows = $query->get();

        return response()->json([
            'data' => $rows->map(fn (ClientInvoice $i) => $this->format($i))->values()->all(),
            'meta' => [
                'count' => $rows->count(),
                'total_ttc' => round((float) $rows->sum('total_ttc'), 2),
            ],
        ]);
    }

    public function meta()
    {
        return response()->json([
            'date_raw' => now()->format('Y-m-d'),
            'depots' => [
                ['value' => 'depot_a', 'label' => 'Ste A. BOUYAHYA'],
                ['value' => 'depot_b', 'label' => 'Ste Fatari et Associes'],
                ['value' => 'depot_c', 'label' => 'Ste Aabach Lilbinae'],
            ],
            'types' => ['Facture', 'Avoir', 'Proforma', 'Autre'],
            'statuts' => self::STATUTS,
            'ices' => $this->rememberedIces(),
        ]);
    }

    public function nextReference(Request $request)
    {
        $validated = $request->validate([
            'depot' => 'required|in:'.implode(',', self::DEPOTS),
            'ignore_id' => 'nullable|integer',
            'date' => 'nullable|date',
        ]);

        $year = isset($validated['date'])
            ? (int) date('Y', strtotime((string) $validated['date']))
            : (int) now()->format('Y');

        return response()->json([
            'reference' => $this->nextReferenceForDepot(
                $validated['depot'],
                isset($validated['ignore_id']) ? (int) $validated['ignore_id'] : null,
                $year,
            ),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validated($request);
        $this->assertSellableItems($validated['depot'], $validated['items']);

        $invoice = DB::transaction(function () use ($validated) {
            $items = collect($validated['items'])->map(function (array $item) {
                $qty = (float) $item['quantity'];
                $price = (float) $item['unit_price'];
                $remise = (float) ($item['remise'] ?? 0);
                $subtotal = round(max(($qty * $price) - $remise, 0), 2);

                return [
                    'article_reference' => $item['article_reference'] ?? null,
                    'description' => $item['description'],
                    'quantity' => $qty,
                    'unit_price' => $price,
                    'remise' => $remise,
                    'total' => $subtotal,
                ];
            });

            $totalHt = round($items->sum('total'), 2);
            $tva = round($totalHt * 0.20, 2);

            $clientName = trim((string) ($validated['client_name'] ?? ''));
            $ice = trim((string) ($validated['ice'] ?? ''));

            $client = Client::query()
                ->whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($clientName)])
                ->first();

            if (! $client) {
                $client = Client::create([
                    'name' => $clientName,
                    'ice' => $ice !== '' ? $ice : null,
                    'status' => 'actif',
                ]);
            } elseif ($ice !== '') {
                $client->update(['ice' => $ice]);
            }

            $invoice = ClientInvoice::create([
                'client_id' => $client->id,
                'depot' => $validated['depot'],
                'client_name' => $clientName !== '' ? $clientName : null,
                'invoice_type' => $validated['invoice_type'] ?? null,
                'statut' => $validated['statut'] ?? null,
                'ice' => $ice !== '' ? $ice : null,
                'reference' => $validated['reference'],
                'invoice_date' => $validated['invoice_date'],
                'total_ht' => $totalHt,
                'tva' => $tva,
                'total_ttc' => round($totalHt + $tva, 2),
                'amount_paid' => 0,
                'status' => 'en_attente',
            ]);

            foreach ($items as $item) {
                $invoice->items()->create($item);
            }

            return $invoice->fresh(['client', 'items', 'payments']);
        });

        return response()->json(['data' => $this->format($invoice)], 201);
    }

    public function show(ClientInvoice $client_invoice)
    {
        return response()->json(['data' => $this->format($client_invoice->load(['client', 'items', 'payments']))]);
    }

    public function update(Request $request, ClientInvoice $client_invoice)
    {
        $validated = $this->validated($request, $client_invoice->id);
        $this->assertSellableItems($validated['depot'], $validated['items'], $client_invoice);

        $invoice = DB::transaction(function () use ($validated, $client_invoice) {
            $items = collect($validated['items'])->map(function (array $item) {
                $qty = (float) $item['quantity'];
                $price = (float) $item['unit_price'];
                $remise = (float) ($item['remise'] ?? 0);
                $subtotal = round(max(($qty * $price) - $remise, 0), 2);

                return [
                    'article_reference' => $item['article_reference'] ?? null,
                    'description' => $item['description'],
                    'quantity' => $qty,
                    'unit_price' => $price,
                    'remise' => $remise,
                    'total' => $subtotal,
                ];
            });

            $totalHt = round($items->sum('total'), 2);
            $tva = round($totalHt * 0.20, 2);
            $clientName = trim((string) ($validated['client_name'] ?? ''));
            $ice = trim((string) ($validated['ice'] ?? ''));

            $client = Client::query()
                ->whereRaw('LOWER(TRIM(name)) = ?', [mb_strtolower($clientName)])
                ->first();

            if (! $client) {
                $client = Client::create([
                    'name' => $clientName,
                    'ice' => $ice !== '' ? $ice : null,
                    'status' => 'actif',
                ]);
            } elseif ($ice !== '') {
                $client->update(['ice' => $ice]);
            }

            $paid = (float) $client_invoice->amount_paid;
            $totalTtc = round($totalHt + $tva, 2);

            $client_invoice->update([
                'client_id' => $client->id,
                'depot' => $validated['depot'],
                'client_name' => $clientName !== '' ? $clientName : null,
                'invoice_type' => $validated['invoice_type'] ?? null,
                'statut' => $validated['statut'] ?? null,
                'ice' => $ice !== '' ? $ice : null,
                'reference' => $validated['reference'],
                'invoice_date' => $validated['invoice_date'],
                'total_ht' => $totalHt,
                'tva' => $tva,
                'total_ttc' => $totalTtc,
                'status' => $paid + 0.009 >= $totalTtc ? 'payee' : ($paid > 0 ? 'partielle' : 'en_attente'),
            ]);

            $client_invoice->items()->delete();
            foreach ($items as $item) {
                $client_invoice->items()->create($item);
            }

            return $client_invoice->fresh(['client', 'items', 'payments']);
        });

        return response()->json(['data' => $this->format($invoice)]);
    }

    public function destroy(ClientInvoice $client_invoice)
    {
        $client_invoice->delete();

        return response()->json(['message' => 'Facture supprimée']);
    }

    private function validated(Request $request, ?int $ignoreId = null): array
    {
        $refRule = Rule::unique('client_invoices', 'reference')
            ->where(fn ($query) => $query->where('depot', $request->input('depot')));
        if ($ignoreId) {
            $refRule->ignore($ignoreId);
        }

        return $request->validate([
            'depot' => 'required|in:'.implode(',', self::DEPOTS),
            'reference' => ['required', 'string', 'max:50', $refRule],
            'invoice_date' => 'required|date',
            'client_name' => 'required|string|max:255',
            'invoice_type' => 'nullable|string|max:100',
            'statut' => 'nullable|in:'.implode(',', self::STATUTS),
            'ice' => 'nullable|string|max:100',
            'items' => 'required|array|min:1',
            'items.*.article_reference' => 'nullable|string|max:100',
            'items.*.description' => 'required|string|max:255',
            'items.*.quantity' => 'required|numeric|min:0.001',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.remise' => 'nullable|numeric|min:0',
        ]);
    }

    /**
     * @return list<array{name: string, ice: string}>
     */
    private function rememberedIces(): array
    {
        $fromClients = Client::query()
            ->whereNotNull('ice')
            ->where('ice', '!=', '')
            ->get(['name', 'ice'])
            ->map(fn (Client $c) => [
                'name' => $c->name,
                'ice' => (string) $c->ice,
            ]);

        $fromInvoices = collect();
        if (Schema::hasColumn('client_invoices', 'ice')) {
            $fromInvoices = ClientInvoice::query()
                ->whereNotNull('ice')
                ->where('ice', '!=', '')
                ->whereNotNull('client_name')
                ->orderByDesc('id')
                ->get(['client_name', 'ice'])
                ->map(fn (ClientInvoice $i) => [
                    'name' => (string) $i->client_name,
                    'ice' => (string) $i->ice,
                ]);
        }

        return $fromClients
            ->concat($fromInvoices)
            ->unique(fn ($row) => mb_strtolower(trim($row['name'])).'|'.mb_strtolower(trim($row['ice'])))
            ->values()
            ->all();
    }

    private function format(ClientInvoice $i): array
    {
        return [
            'id' => $i->id,
            'reference' => $i->reference,
            'invoice_date' => $i->invoice_date?->format('d/m/Y'),
            'invoice_date_raw' => $i->invoice_date?->format('Y-m-d'),
            'depot' => $i->depot,
            'depot_label' => match ($i->depot) {
                'depot_b' => 'Ste Fatari et Associes',
                'depot_c' => 'Ste Aabach Lilbinae',
                'depot_a' => 'Ste A. BOUYAHYA',
                default => $i->depot ?: '—',
            },
            'client_id' => $i->client_id,
            'client_code' => $i->client_id
                ? 'CLT_'.str_pad((string) $i->client_id, 4, '0', STR_PAD_LEFT)
                : null,
            'client_name' => $i->client_name ?: ($i->client?->name ?? '—'),
            'client_reglement' => $i->client?->reglement,
            'invoice_type' => $i->invoice_type,
            'statut' => $i->statut,
            'ice' => $i->ice ?: ($i->client?->ice ?? null),
            'payment_mode' => $this->lastPaymentMode($i),
            'payment_doc' => $this->lastPaymentDoc($i),
            'total_ht' => round((float) $i->total_ht, 2),
            'tva' => round((float) $i->tva, 2),
            'total_ttc' => round((float) $i->total_ttc, 2),
            'amount_paid' => round((float) $i->amount_paid, 2),
            'solde' => round(max((float) $i->total_ttc - (float) $i->amount_paid, 0), 2),
            'status' => $i->status,
            'items' => $this->formatItems($i),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function formatItems(ClientInvoice $invoice): array
    {
        $refs = $invoice->items
            ->pluck('article_reference')
            ->filter()
            ->unique()
            ->values();

        $units = $refs->isEmpty()
            ? collect()
            : Product::query()->whereIn('reference', $refs)->pluck('unit', 'reference');

        return $invoice->items->map(function ($item) use ($units) {
            $unit = $item->article_reference ? ($units[$item->article_reference] ?? null) : null;

            return [
                'id' => $item->id,
                'article_reference' => $item->article_reference,
                'description' => $item->description,
                'unit' => $unit ? (string) $unit : null,
                'quantity' => (float) $item->quantity,
                'unit_price' => round((float) $item->unit_price, 2),
                'remise' => round((float) ($item->remise ?? 0), 2),
                'total' => round((float) $item->total, 2),
            ];
        })->values()->all();
    }

    private function lastPayment(ClientInvoice $invoice): ?Payment
    {
        if ($invoice->relationLoaded('payments')) {
            return $invoice->payments->sortByDesc('id')->first();
        }

        return $invoice->payments()->latest('id')->first();
    }

    private function lastPaymentMode(ClientInvoice $invoice): ?string
    {
        $method = $this->lastPayment($invoice)?->method;

        return $method ? (string) $method : ($invoice->client?->reglement ?: null);
    }

    private function lastPaymentDoc(ClientInvoice $invoice): ?string
    {
        $ref = $this->lastPayment($invoice)?->reference;

        return $ref ? (string) $ref : null;
    }

    private function nextReferenceForDepot(string $depot, ?int $ignoreId = null, ?int $year = null): string
    {
        $year ??= (int) now()->format('Y');
        $query = ClientInvoice::query()->where('depot', $depot);
        if ($ignoreId) {
            $query->where('id', '!=', $ignoreId);
        }

        $max = 0;
        $width = 4;
        foreach ($query->orderBy('id')->pluck('reference') as $reference) {
            if (! preg_match('/^FACT\s+(\d+)\s*\/\s*(\d{4})$/i', trim((string) $reference), $match)) {
                continue;
            }
            if ((int) $match[2] !== $year) {
                continue;
            }
            $num = (int) $match[1];
            $digits = strlen($match[1]);
            if ($num > $max || ($num === $max && $digits > $width)) {
                $max = $num;
                $width = max(4, $digits);
            }
        }

        $start = $year === 2026 ? 146 : 1;
        $next = max($max + 1, $start);

        return 'FACT '.str_pad((string) $next, max(4, $width), '0', STR_PAD_LEFT).'/'.$year;
    }

    /**
     * @param  list<array<string, mixed>>  $items
     */
    private function assertSellableItems(string $depot, array $items, ?ClientInvoice $existing = null): void
    {
        $stock = [];
        foreach (app(SupplierInvoiceApiController::class)->stockForDepot($depot) as $row) {
            $stock[$row['article_key']] = $row;
        }

        $restored = [];
        if ($existing) {
            $existing->loadMissing('items');
            foreach ($existing->items as $item) {
                $key = $this->articleKey($item->article_reference, $item->description);
                $restored[$key] = ($restored[$key] ?? 0) + (float) $item->quantity;
            }
        }

        $needed = [];
        foreach ($items as $item) {
            $reference = trim((string) ($item['article_reference'] ?? ''));
            $description = trim((string) ($item['description'] ?? ''));
            $key = $this->articleKey($reference, $description);
            $label = trim($reference.' '.$description);
            $needed[$key] = ($needed[$key] ?? 0) + (float) $item['quantity'];

            if (! isset($stock[$key])) {
                throw ValidationException::withMessages([
                    'items' => 'Produit introuvable : '.$label,
                ]);
            }

            $available = (float) $stock[$key]['stock_actuel'] + ($restored[$key] ?? 0);
            if ($available <= 0.0005) {
                throw ValidationException::withMessages([
                    'items' => 'Produit en rupture : '.$label,
                ]);
            }
        }

        foreach ($needed as $key => $qty) {
            $available = (float) $stock[$key]['stock_actuel'] + ($restored[$key] ?? 0);
            if ($qty - $available > 0.0005) {
                $row = $stock[$key];
                $label = trim(($row['reference'] ?? '').' '.($row['designation'] ?? ''));
                throw ValidationException::withMessages([
                    'items' => 'Produit en rupture : '.$label,
                ]);
            }
        }
    }

    private function articleKey(?string $reference, ?string $description): string
    {
        $reference = mb_strtolower(trim((string) $reference));

        return $reference !== ''
            ? 'ref:'.$reference
            : 'desc:'.mb_strtolower(trim((string) $description));
    }
}
