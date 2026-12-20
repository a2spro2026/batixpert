<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DepotStockAdjustment;
use App\Models\Product;
use App\Models\SupplierInvoice;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class SupplierInvoiceApiController extends Controller
{
    private const DEPOTS = ['depot_a', 'depot_b', 'depot_c'];

    private const STATUTS = ['brouillon', 'en_attente', 'partielle', 'payee', 'en_retard', 'annulee'];

    public function index(Request $request)
    {
        $query = SupplierInvoice::with(['supplier', 'items.product'])
            ->when($request->depot, fn ($q, $d) => $q->where('depot', $d))
            ->latest('invoice_date')
            ->latest('id');

        $invoices = $query->get();
        $units = $this->unitsFor($invoices);

        $totalsQuery = SupplierInvoice::query()->when($request->depot, fn ($q, $d) => $q->where('depot', $d));

        return response()->json([
            'data' => $invoices->map(fn ($i) => $this->format($i, $units))->values()->all(),
            'meta' => [
                'total_ht' => number_format((float) (clone $totalsQuery)->sum('total_ht'), 2, '.', ''),
                'total_ttc' => number_format((float) (clone $totalsQuery)->sum('total_ttc'), 2, '.', ''),
                'count' => $invoices->count(),
            ],
        ]);
    }

    public function stock(Request $request)
    {
        $validated = $request->validate([
            'depot' => 'required|in:'.implode(',', self::DEPOTS),
        ]);

        return response()->json(['data' => $this->stockForDepot($validated['depot'])]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function stockForDepot(string $depot): array
    {
        return $this->buildStock($depot);
    }

    /**
     * Ajuste / augmente le stock d'un article (qty_adjust relatif aux factures).
     */
    public function adjustStock(Request $request)
    {
        $validated = $request->validate([
            'depot' => 'required|in:'.implode(',', self::DEPOTS),
            'reference' => 'nullable|string|max:100',
            'designation' => 'nullable|string|max:255',
            'qty_adjust' => 'nullable|numeric',
            'delta' => 'nullable|numeric',
        ]);

        if (! array_key_exists('delta', $validated) && ! array_key_exists('qty_adjust', $validated)) {
            return response()->json(['message' => 'qty_adjust ou delta requis.'], 422);
        }

        $reference = trim((string) ($validated['reference'] ?? ''));
        $designation = trim((string) ($validated['designation'] ?? ''));
        if ($reference === '' && $designation === '') {
            return response()->json(['message' => 'Référence ou désignation requise.'], 422);
        }

        $key = $this->articleKey($reference, $designation);
        $row = DepotStockAdjustment::query()->firstOrNew([
            'depot' => $validated['depot'],
            'article_key' => $key,
        ]);

        $current = (float) ($row->exists ? $row->qty_adjust : 0);
        if (array_key_exists('delta', $validated) && $validated['delta'] !== null) {
            $next = round($current + (float) $validated['delta'], 3);
        } else {
            $next = round((float) $validated['qty_adjust'], 3);
        }

        $row->fill([
            'article_reference' => $reference !== '' ? $reference : null,
            'designation' => $designation !== '' ? $designation : ($row->designation ?: null),
            'qty_adjust' => $next,
        ])->save();

        return response()->json([
            'data' => collect($this->buildStock($validated['depot']))
                ->first(fn (array $item) => $item['article_key'] === $key),
            'meta' => ['qty_adjust' => $next],
        ]);
    }

    /**
     * Ajoute un article manuel au stock du dépôt (hors facture).
     */
    public function addStockItem(Request $request)
    {
        $validated = $request->validate([
            'depot' => 'required|in:'.implode(',', self::DEPOTS),
            'reference' => 'nullable|string|max:100',
            'designation' => 'required|string|max:255',
            'quantity' => 'required|numeric|min:0',
        ]);

        $reference = trim((string) ($validated['reference'] ?? ''));
        $designation = trim((string) $validated['designation']);
        $key = $this->articleKey($reference, $designation);

        $row = DepotStockAdjustment::query()->firstOrNew([
            'depot' => $validated['depot'],
            'article_key' => $key,
        ]);
        $row->fill([
            'article_reference' => $reference !== '' ? $reference : null,
            'designation' => $designation,
            'qty_adjust' => round((float) ($row->exists ? $row->qty_adjust : 0) + (float) $validated['quantity'], 3),
        ])->save();

        return response()->json([
            'data' => collect($this->buildStock($validated['depot']))
                ->first(fn (array $item) => $item['article_key'] === $key),
        ], 201);
    }

    public function meta()
    {
        return response()->json([
            'next_ref' => $this->nextReference(),
            'date' => now()->format('d/m/Y'),
            'date_raw' => now()->format('Y-m-d'),
            'depots' => [
                ['value' => 'depot_a', 'label' => 'Ste A. BOUYAHYA'],
                ['value' => 'depot_b', 'label' => 'Ste Fatari et Associes'],
                ['value' => 'depot_c', 'label' => 'Ste Aabach Lilbinae'],
            ],
            'statuts' => self::STATUTS,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validated($request);
        $photoPath = $request->file('photo')?->store('supplier-invoices', 'public');

        $invoice = DB::transaction(function () use ($validated, $photoPath) {
            $totalHt = round(collect($validated['items'])->sum(fn ($item) => $item['quantity'] * $item['unit_price']), 2);
            $tva = round($totalHt * 0.20, 2);

            $invoice = SupplierInvoice::create([
                'supplier_id' => $validated['supplier_id'],
                'chantier_id' => $validated['chantier_id'] ?? null,
                'depot' => $validated['depot'],
                'reference' => $validated['reference'],
                'invoice_date' => $validated['invoice_date'],
                'payment_mode' => $validated['payment_mode'] ?? null,
                'photo_path' => $photoPath,
                'total_ht' => $totalHt,
                'tva' => $tva,
                'total_ttc' => round($totalHt + $tva, 2),
                'status' => 'en_attente',
            ]);

            foreach ($validated['items'] as $item) {
                $invoice->items()->create([
                    // Stock facturation STE isolé : pas de lien products / bons / mouvements.
                    'product_id' => null,
                    'article_reference' => $item['article_reference'] ?? null,
                    'description' => $item['description'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total' => round($item['quantity'] * $item['unit_price'], 2),
                ]);
            }

            return $invoice->fresh(['supplier', 'items']);
        });

        return response()->json(['data' => $this->format($invoice)], 201);
    }

    public function show(SupplierInvoice $supplier_invoice)
    {
        $supplier_invoice->load(['supplier', 'items.product']);

        return response()->json(['data' => $this->format($supplier_invoice, $this->unitsFor(collect([$supplier_invoice])))]);
    }

    public function update(Request $request, SupplierInvoice $supplier_invoice)
    {
        $validated = $this->validated($request, $supplier_invoice->id);
        $oldPhotoPath = $supplier_invoice->photo_path;
        $photoPath = $request->file('photo')?->store('supplier-invoices', 'public');

        $invoice = DB::transaction(function () use ($validated, $supplier_invoice, $photoPath) {
            $totalHt = round(collect($validated['items'])->sum(fn ($item) => $item['quantity'] * $item['unit_price']), 2);
            $tva = round($totalHt * 0.20, 2);

            $supplier_invoice->update([
                'supplier_id' => $validated['supplier_id'],
                'chantier_id' => $validated['chantier_id'] ?? null,
                'depot' => $validated['depot'],
                'reference' => $validated['reference'],
                'invoice_date' => $validated['invoice_date'],
                'payment_mode' => $validated['payment_mode'] ?? null,
                'photo_path' => $photoPath ?: $supplier_invoice->photo_path,
                'total_ht' => $totalHt,
                'tva' => $tva,
                'total_ttc' => round($totalHt + $tva, 2),
            ]);

            $supplier_invoice->items()->delete();
            foreach ($validated['items'] as $item) {
                $supplier_invoice->items()->create([
                    'product_id' => null,
                    'article_reference' => $item['article_reference'] ?? null,
                    'description' => $item['description'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total' => round($item['quantity'] * $item['unit_price'], 2),
                ]);
            }

            return $supplier_invoice->fresh(['supplier', 'items']);
        });

        if ($photoPath && $oldPhotoPath) {
            Storage::disk('public')->delete($oldPhotoPath);
        }

        return response()->json(['data' => $this->format($invoice)]);
    }

    public function destroy(SupplierInvoice $supplier_invoice)
    {
        if ($supplier_invoice->photo_path) {
            Storage::disk('public')->delete($supplier_invoice->photo_path);
        }
        $supplier_invoice->delete();

        return response()->json(['message' => 'Facture supprimée']);
    }

    private function validated(Request $request, ?int $ignoreId = null): array
    {
        $refRule = 'required|string|max:50|unique:supplier_invoices,reference';
        if ($ignoreId) {
            $refRule .= ','.$ignoreId;
        }

        return $request->validate([
            'supplier_id' => 'required|exists:suppliers,id',
            'chantier_id' => 'nullable|exists:chantiers,id',
            'depot' => 'required|in:'.implode(',', self::DEPOTS),
            'reference' => $refRule,
            'invoice_date' => 'required|date',
            'payment_mode' => 'nullable|string|max:100',
            'photo' => 'nullable|image|max:5120',
            'items' => 'required|array|min:1',
            'items.*.article_reference' => 'nullable|string|max:100',
            'items.*.description' => 'required|string|max:255',
            'items.*.quantity' => 'required|numeric|min:0.001',
            'items.*.unit_price' => 'required|numeric|min:0',
        ]);
    }

    private function nextReference(): string
    {
        $last = SupplierInvoice::query()->orderByDesc('id')->value('id') ?? 0;

        return 'FA-'.str_pad((string) ($last + 1), 4, '0', STR_PAD_LEFT);
    }

    private function unitsFor($invoices)
    {
        $refs = collect($invoices)
            ->flatMap(fn (SupplierInvoice $invoice) => $invoice->items->pluck('article_reference'))
            ->filter()
            ->unique()
            ->values();

        if ($refs->isEmpty()) {
            return collect();
        }

        return Product::query()->whereIn('reference', $refs)->pluck('unit', 'reference');
    }

    private function format(SupplierInvoice $i, $units = null): array
    {
        $i->loadMissing(['supplier', 'items.product']);
        $units ??= $this->unitsFor(collect([$i]));

        return [
            'id' => $i->id,
            'reference' => $i->reference,
            'invoice_date' => $i->invoice_date?->format('d/m/Y'),
            'invoice_date_raw' => $i->invoice_date?->format('Y-m-d'),
            'payment_mode' => $i->payment_mode,
            'photo_url' => $i->photo_path ? asset('storage/'.$i->photo_path) : null,
            'supplier_id' => $i->supplier_id,
            'supplier_code' => $i->supplier?->code,
            'fournisseur' => $i->supplier?->name ?? '—',
            'ice' => $i->supplier?->ice,
            'depot' => $i->depot,
            'depot_label' => $this->depotLabel($i->depot),
            'total_ht' => round((float) $i->total_ht, 2),
            'tva' => round((float) $i->tva, 2),
            'total_ttc' => round((float) $i->total_ttc, 2),
            'amount_paid' => round((float) $i->amount_paid, 2),
            'solde' => round((float) $i->total_ttc - (float) $i->amount_paid, 2),
            'status' => $i->status,
            'notes' => $i->notes,
            'items' => $i->items->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'article_reference' => $item->article_reference,
                'description' => $item->description,
                'unit' => $item->product?->unit ?: ($units[$item->article_reference] ?? null),
                'quantity' => (float) $item->quantity,
                'unit_price' => round((float) $item->unit_price, 2),
                'total' => round((float) $item->total, 2),
            ])->values()->all(),
        ];
    }

    private function depotLabel(?string $depot): string
    {
        return match ($depot) {
            'depot_b' => 'Ste Fatari et Associes',
            'depot_c' => 'Ste Aabach Lilbinae',
            default => 'Ste A. BOUYAHYA',
        };
    }

    private function articleKey(?string $reference, ?string $description): string
    {
        $reference = mb_strtolower(trim((string) $reference));

        return $reference !== ''
            ? 'ref:'.$reference
            : 'desc:'.mb_strtolower(trim((string) $description));
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildStock(string $depot): array
    {
        $products = [];
        $purchaseRows = DB::table('supplier_invoice_items as i')
            ->join('supplier_invoices as f', 'f.id', '=', 'i.supplier_invoice_id')
            ->where('f.depot', $depot)
            ->select('i.article_reference', 'i.description', 'i.quantity')
            ->get();

        foreach ($purchaseRows as $row) {
            $key = $this->articleKey($row->article_reference, $row->description);
            if (! isset($products[$key])) {
                $products[$key] = [
                    'article_key' => $key,
                    'reference' => $row->article_reference,
                    'designation' => $row->description,
                    'stock_initial' => 0.0,
                    'qty_adjust' => 0.0,
                ];
            }
            $products[$key]['stock_initial'] += (float) $row->quantity;
        }

        $adjustments = DepotStockAdjustment::query()
            ->where('depot', $depot)
            ->get();

        foreach ($adjustments as $adj) {
            $key = $adj->article_key;
            if (! isset($products[$key])) {
                $products[$key] = [
                    'article_key' => $key,
                    'reference' => $adj->article_reference,
                    'designation' => $adj->designation,
                    'stock_initial' => 0.0,
                    'qty_adjust' => 0.0,
                ];
            }
            $products[$key]['qty_adjust'] = (float) $adj->qty_adjust;
            if (! $products[$key]['reference'] && $adj->article_reference) {
                $products[$key]['reference'] = $adj->article_reference;
            }
            if (! $products[$key]['designation'] && $adj->designation) {
                $products[$key]['designation'] = $adj->designation;
            }
        }

        // Sorties STE : uniquement factures de vente (aucun lien avec bons de vente / mouvements stock).
        $sales = [];
        $currentMonth = now()->format('Y-m');
        if (Schema::hasColumn('client_invoices', 'depot')) {
            $invoiceSaleRows = DB::table('client_invoice_items as i')
                ->join('client_invoices as f', 'f.id', '=', 'i.client_invoice_id')
                ->where('f.depot', $depot)
                ->where('f.status', '!=', 'annulee')
                ->select('i.article_reference', 'i.description', 'i.quantity', 'f.invoice_date')
                ->get();

            foreach ($invoiceSaleRows as $row) {
                $key = $this->articleKey($row->article_reference, $row->description);
                $sales[$key] ??= ['month' => 0.0, 'total' => 0.0];
                $sales[$key]['total'] += (float) $row->quantity;
                if (substr((string) $row->invoice_date, 0, 7) === $currentMonth) {
                    $sales[$key]['month'] += (float) $row->quantity;
                }
            }
        }

        return collect($products)->map(function (array $product, string $key) use ($sales) {
            $sold = $sales[$key] ?? ['month' => 0.0, 'total' => 0.0];
            $stockInitial = (float) $product['stock_initial'];
            $qtyAdjust = (float) $product['qty_adjust'];

            return [
                'article_key' => $product['article_key'],
                'reference' => $product['reference'],
                'designation' => $product['designation'],
                'stock_initial' => round($stockInitial, 3),
                'qty_adjust' => round($qtyAdjust, 3),
                'vente_mois' => round($sold['month'], 3),
                'stock_actuel' => round($stockInitial + $qtyAdjust - $sold['total'], 3),
            ];
        })->sortBy('reference', SORT_NATURAL | SORT_FLAG_CASE)->values()->all();
    }
}
