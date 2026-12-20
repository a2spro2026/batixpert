<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use App\Support\PaymentSettlement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PurchaseOrderApiController extends Controller
{
    public function index(Request $request)
    {
        $query = PurchaseOrder::with(['supplier', 'items', 'paymentAllocations.payment'])
            ->when($request->search, fn ($q, $s) => $q->where('reference', 'like', "%{$s}%")
                ->orWhere('designation', 'like', "%{$s}%"))
            ->latest('order_date');

        if ($request->boolean('all')) {
            $orders = $query->get()->map(fn ($o) => $this->formatOrder($o));
            $totalMontant = round($orders->sum(fn ($o) => (float) $o['montant']), 2);
            // Hors Imp / Dévalidé / Report — montant des chèques effectifs.
            $totalReglements = round((float) SupplierPayment::query()
                ->where(function ($q) {
                    $q->whereNull('statut')
                        ->orWhere('statut', '')
                        ->orWhereNotIn('statut', PaymentSettlement::NON_SETTLING_STATUTS);
                })
                ->sum('montant'), 2);
            // Reliquat = total règlements effectifs − total bons (ex. 142300 − 140000 = 2300).
            // Hors Imp / Dévalidé / Report. Positif = trop-perçu.
            $totalReliquat = round($totalReglements - $totalMontant, 2);
            $totalSolde = round($orders->sum(fn ($o) => (float) $o['solde']), 2);

            return response()->json([
                'data' => $orders,
                'meta' => [
                    'next_ref' => $this->nextReference(),
                    'next_refs' => $this->nextReferencesByYear(),
                    'date' => now()->format('d/m/Y'),
                    'total_montant' => number_format($totalMontant, 2, '.', ''),
                    'total_reglements' => number_format($totalReglements, 2, '.', ''),
                    'total_solde' => number_format($totalSolde, 2, '.', ''),
                    'reliquat' => number_format($totalReliquat, 2, '.', ''),
                ],
            ]);
        }

        return response()->json($query->paginate(15)->through(fn ($o) => $this->formatOrder($o)));
    }

    public function balance(Request $request)
    {
        $mois = $request->mois;
        $supplierId = $request->supplier_id;
        $monthFilter = $mois && preg_match('/^\d{4}-\d{2}$/', $mois);

        $achatsQuery = PurchaseOrder::query()
            ->where('status', '!=', 'annule')
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->when($monthFilter, function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('order_date', $year)->whereMonth('order_date', $month);
            });

        $achatsBySupplier = $achatsQuery
            ->selectRaw('supplier_id, SUM(total_ttc) as total_achats, MAX(order_date) as derniere_commande')
            ->groupBy('supplier_id')
            ->get()
            ->keyBy('supplier_id');

        $paiementsQuery = SupplierPayment::query()
            ->when($supplierId, fn ($q, $id) => $q->where('supplier_id', $id))
            ->when($monthFilter, function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('payment_date', $year)->whereMonth('payment_date', $month);
            });

        $paiementsBySupplier = $paiementsQuery
            ->selectRaw('supplier_id, SUM(montant) as montant_paye, MAX(payment_date) as dernier_paiement')
            ->groupBy('supplier_id')
            ->get()
            ->keyBy('supplier_id');

        $supplierIds = $achatsBySupplier->keys()
            ->merge($paiementsBySupplier->keys())
            ->unique()
            ->filter()
            ->values();

        $suppliers = Supplier::whereIn('id', $supplierIds)->get()->keyBy('id');

        $rows = $supplierIds->map(function ($sid) use ($achatsBySupplier, $paiementsBySupplier, $suppliers) {
            $achats = $achatsBySupplier->get($sid);
            $paiements = $paiementsBySupplier->get($sid);

            $totalAchats = round((float) ($achats->total_achats ?? 0), 2);
            $montantPaye = round((float) ($paiements->montant_paye ?? 0), 2);
            $solde = round(max($totalAchats - $montantPaye, 0), 2);
            $reliquat = round(max($montantPaye - $totalAchats, 0), 2);

            $derniereCommande = $achats->derniere_commande ?? null;
            $dernierPaiement = $paiements->dernier_paiement ?? null;
            $derniereActivite = collect([$derniereCommande, $dernierPaiement])
                ->filter()
                ->map(fn ($d) => $d instanceof \Carbon\Carbon ? $d : \Carbon\Carbon::parse($d))
                ->sortDesc()
                ->first();

            return [
                'id' => $sid,
                'supplier_id' => $sid,
                'date' => $derniereActivite?->format('d/m/Y'),
                'fournisseur' => $suppliers->get($sid)?->name ?? '—',
                'total_achats' => $totalAchats,
                'montant_paye' => $montantPaye,
                'solde' => $solde,
                'reliquat' => $reliquat,
            ];
        })->sortByDesc(fn ($row) => $row['date'] ?? '')->values();

        $totalAchats = round($rows->sum(fn ($r) => (float) $r['total_achats']), 2);
        $soldeTotal = round($rows->sum(fn ($r) => (float) $r['solde']), 2);
        $reliquatTotal = round($rows->sum(fn ($r) => (float) $r['reliquat']), 2);

        return response()->json([
            'data' => $rows->all(),
            'meta' => [
                'total_achats' => number_format($totalAchats, 2, '.', ''),
                'solde_total' => number_format($soldeTotal, 2, '.', ''),
                'reliquat_total' => number_format($reliquatTotal, 2, '.', ''),
            ],
        ]);
    }

    public function balanceClients(Request $request)
    {
        $validated = $request->validate([
            'supplier_id' => 'required|integer|exists:suppliers,id',
            'mois' => 'nullable|string',
        ]);

        $supplierId = (int) $validated['supplier_id'];
        $mois = $validated['mois'] ?? null;
        $monthFilter = $mois && preg_match('/^\d{4}-\d{2}$/', $mois);

        $supplier = Supplier::find($supplierId);
        $fournisseur = $supplier?->name ?? '—';

        $orders = PurchaseOrder::query()
            ->with('paymentAllocations')
            ->where('supplier_id', $supplierId)
            ->where('status', '!=', 'annule')
            ->when($monthFilter, function ($q) use ($mois) {
                [$year, $month] = explode('-', $mois);
                $q->whereYear('order_date', $year)->whereMonth('order_date', $month);
            })
            ->get();

        $grouped = [];

        foreach ($orders as $order) {
            $clientName = trim((string) ($order->client_livre ?? ''));
            $key = $clientName === '' ? '__sans__' : mb_strtolower($clientName);

            if (! isset($grouped[$key])) {
                $grouped[$key] = [
                    'client' => $clientName === '' ? '—' : $clientName,
                    'montant' => 0.0,
                    'montant_paye' => 0.0,
                ];
            }

            $paidFromAlloc = $order->paymentAllocations;
            $paid = $paidFromAlloc->isNotEmpty()
                ? round((float) $paidFromAlloc->sum('amount'), 2)
                : round((float) ($order->montant_paye ?? 0), 2);

            $grouped[$key]['montant'] += (float) $order->total_ttc;
            $grouped[$key]['montant_paye'] += $paid;
        }

        $rows = collect($grouped)
            ->map(function (array $item) use ($fournisseur) {
                $montant = round($item['montant'], 2);
                $montantPaye = round($item['montant_paye'], 2);

                return [
                    'fournisseur' => $fournisseur,
                    'client' => $item['client'],
                    'montant' => $montant,
                    'montant_paye' => $montantPaye,
                    'solde' => round(max($montant - $montantPaye, 0), 2),
                    'reliquat' => round(max($montantPaye - $montant, 0), 2),
                ];
            })
            ->sortBy(fn ($row) => mb_strtolower($row['client']))
            ->values()
            ->all();

        return response()->json([
            'data' => $rows,
            'meta' => [
                'fournisseur' => $fournisseur,
                'supplier_id' => $supplierId,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validated($request);
        $items = $this->normalizeItems($validated);

        $order = DB::transaction(function () use ($validated, $items, $request) {
            $subtotal = collect($items)->sum('total');
            $amounts = $this->amountsFromTtc((float) $subtotal);
            $first = $items[0] ?? null;

            $order = PurchaseOrder::create([
                'supplier_id' => $validated['supplier_id'],
                'order_date' => $validated['order_date'],
                'bc_number' => $validated['bc_number'] ?? null,
                'reglement' => $validated['reglement'] ?? null,
                'echeance' => $validated['echeance'] ?? null,
                'city' => $validated['city'] ?? null,
                'client_livre' => $validated['client_livre'] ?? null,
                'chauffeur' => $validated['chauffeur'] ?? null,
                'matricule' => $validated['matricule'] ?? null,
                'designation' => $first['description'] ?? null,
                'article_ref' => $first['article_ref'] ?? null,
                'unit' => $first['unit'] ?? null,
                'unit_price' => $first['unit_price'] ?? 0,
                'quantity' => $first['quantity'] ?? 1,
                'reference' => 'BA-PENDING',
                'subtotal' => $amounts['total_ttc'],
                'total_ht' => $amounts['total_ht'],
                'tva' => $amounts['tva'],
                'total_ttc' => $amounts['total_ttc'],
                'status' => $validated['status'] ?? 'valide',
                'user_id' => $request->user()->id,
            ]);

            $order->update(['reference' => $this->nextReference((int) \Illuminate\Support\Carbon::parse($validated['order_date'])->format('Y'))]);
            $this->syncItems($order, $items);

            return $order->fresh(['supplier', 'items']);
        });

        return response()->json($this->formatOrder($order), 201);
    }

    public function show(PurchaseOrder $purchaseOrder)
    {
        return response()->json($this->formatOrder($purchaseOrder->load(['supplier', 'items'])));
    }

    public function update(Request $request, PurchaseOrder $purchaseOrder)
    {
        $validated = $this->validated($request, true);
        $items = $this->normalizeItems($validated);
        $subtotal = collect($items)->sum('total');
        $amounts = $this->amountsFromTtc((float) $subtotal);
        $first = $items[0] ?? null;

        DB::transaction(function () use ($purchaseOrder, $validated, $items, $amounts, $first) {
            $purchaseOrder->update([
                'supplier_id' => $validated['supplier_id'] ?? $purchaseOrder->supplier_id,
                'order_date' => $validated['order_date'] ?? $purchaseOrder->order_date,
                'bc_number' => array_key_exists('bc_number', $validated) ? $validated['bc_number'] : $purchaseOrder->bc_number,
                'reglement' => array_key_exists('reglement', $validated) ? $validated['reglement'] : $purchaseOrder->reglement,
                'echeance' => array_key_exists('echeance', $validated) ? $validated['echeance'] : $purchaseOrder->echeance,
                'city' => array_key_exists('city', $validated) ? $validated['city'] : $purchaseOrder->city,
                'client_livre' => array_key_exists('client_livre', $validated) ? $validated['client_livre'] : $purchaseOrder->client_livre,
                'chauffeur' => array_key_exists('chauffeur', $validated) ? $validated['chauffeur'] : $purchaseOrder->chauffeur,
                'matricule' => array_key_exists('matricule', $validated) ? $validated['matricule'] : $purchaseOrder->matricule,
                'designation' => $first['description'] ?? $purchaseOrder->designation,
                'article_ref' => $first['article_ref'] ?? $purchaseOrder->article_ref,
                'unit' => $first['unit'] ?? $purchaseOrder->unit,
                'unit_price' => $first['unit_price'] ?? $purchaseOrder->unit_price,
                'quantity' => $first['quantity'] ?? $purchaseOrder->quantity,
                'subtotal' => $amounts['total_ttc'],
                'total_ht' => $amounts['total_ht'],
                'tva' => $amounts['tva'],
                'total_ttc' => $amounts['total_ttc'],
                'status' => $validated['status'] ?? $purchaseOrder->status,
            ]);

            $this->syncItems($purchaseOrder, $items);
        });

        return response()->json($this->formatOrder($purchaseOrder->fresh(['supplier', 'items'])));
    }

    public function validateOrder(PurchaseOrder $purchaseOrder)
    {
        $purchaseOrder->update(['status' => 'valide']);

        return response()->json($this->formatOrder($purchaseOrder));
    }

    public function destroy(PurchaseOrder $purchaseOrder)
    {
        $purchaseOrder->delete();

        return response()->json(['message' => 'Bon d\'achat supprimé']);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $rules = [
            'supplier_id' => ($partial ? 'sometimes' : 'required').'|exists:suppliers,id',
            'order_date' => ($partial ? 'sometimes' : 'required').'|date',
            'bc_number' => 'nullable|string|max:50',
            'reglement' => 'nullable|in:Esp,Chq,Eff,Vir,Vers',
            'echeance' => 'nullable|string|max:20',
            'city' => 'nullable|string|max:255',
            'client_livre' => 'nullable|string|max:255',
            'chauffeur' => 'nullable|string|max:255',
            'matricule' => 'nullable|string|max:50',
            'status' => 'nullable|in:en_attente,valide,annule,recu_partiel,recu',
            'items' => ($partial ? 'sometimes' : 'required').'|array|min:1',
            'items.*.product_id' => 'nullable|exists:products,id',
            'items.*.article_ref' => 'nullable|string|max:100',
            'items.*.description' => 'required|string|max:255',
            'items.*.unit' => 'nullable|string|max:20',
            'items.*.quantity' => 'required|numeric|min:0.001',
            'items.*.unit_price' => 'required|numeric|min:0',
            // compat ancien format mono-ligne
            'designation' => 'nullable|string|max:255',
            'article_ref' => 'nullable|string|max:100',
            'unit' => 'nullable|string|max:20',
            'unit_price' => 'nullable|numeric|min:0',
            'quantity' => 'nullable|numeric|min:0.001',
            'subtotal' => 'nullable|numeric|min:0',
        ];

        return $request->validate($rules);
    }

    /** Le prix saisi est TTC. TVA 20 % : HT = TTC / 1,20. */
    private function amountsFromTtc(float $totalTtc): array
    {
        $totalTtc = round($totalTtc, 2);
        $totalHt = round($totalTtc / 1.20, 2);

        return [
            'total_ttc' => $totalTtc,
            'total_ht' => $totalHt,
            'tva' => round($totalTtc - $totalHt, 2),
        ];
    }

    private function normalizeItems(array $validated): array
    {
        if (! empty($validated['items']) && is_array($validated['items'])) {
            return collect($validated['items'])->map(function ($item) {
                $qty = (float) ($item['quantity'] ?? 1);
                $price = (float) ($item['unit_price'] ?? 0);

                return [
                    'product_id' => $item['product_id'] ?? null,
                    'article_ref' => $item['article_ref'] ?? null,
                    'description' => $item['description'] ?? 'Article',
                    'unit' => $item['unit'] ?? null,
                    'quantity' => $qty,
                    'unit_price' => $price,
                    'total' => round($qty * $price, 2),
                ];
            })->values()->all();
        }

        $qty = (float) ($validated['quantity'] ?? 1);
        $price = (float) ($validated['unit_price'] ?? 0);

        return [[
            'product_id' => null,
            'article_ref' => $validated['article_ref'] ?? null,
            'description' => $validated['designation'] ?? 'Bon d\'achat',
            'unit' => $validated['unit'] ?? null,
            'quantity' => $qty,
            'unit_price' => $price,
            'total' => round($qty * $price, 2),
        ]];
    }

    private function syncItems(PurchaseOrder $order, array $items): void
    {
        $order->items()->delete();
        foreach ($items as $item) {
            $order->items()->create([
                'product_id' => $item['product_id'],
                'article_ref' => $item['article_ref'],
                'description' => $item['description'],
                'unit' => $item['unit'],
                'quantity' => $item['quantity'],
                'unit_price' => $item['unit_price'],
                'tva_rate' => 20,
                'total' => $item['total'],
            ]);
        }
    }

    /** Prochain n° B-A pour l'exercice (année de la date du bon). */
    private function nextReference(?int $year = null): string
    {
        $year ??= (int) now()->format('Y');
        $prefix = 'B-A'.substr((string) $year, -2).'/';
        $last = PurchaseOrder::where('reference', 'like', $prefix.'%')
            ->pluck('reference')
            ->map(fn ($reference) => (int) substr($reference, strrpos($reference, '/') + 1))
            ->max() ?? 0;

        return $this->referenceFor($last + 1, $year);
    }

    /** @return array<string, string> prochains n° par exercice (2025 → année courante) */
    private function nextReferencesByYear(): array
    {
        $refs = [];
        for ($y = 2025; $y <= (int) now()->format('Y') + 1; $y++) {
            $refs[(string) $y] = $this->nextReference($y);
        }

        return $refs;
    }

    private function referenceFor(int $id, int $year): string
    {
        return 'B-A'.substr((string) $year, -2).'/'.str_pad((string) $id, 4, '0', STR_PAD_LEFT);
    }

    private function formatOrder(PurchaseOrder $order): array
    {
        $order->loadMissing(['supplier', 'items', 'paymentAllocations.payment']);

        $amounts = $this->amountsFromTtc((float) ($order->total_ttc ?: $order->subtotal));
        $montantBon = $amounts['total_ttc'];
        $montantPaye = $order->effectiveMontantPaye();
        $solde = $order->computeSolde();
        $reliquat = round(max($montantPaye - $montantBon, 0), 2);

        return [
            'id' => $order->id,
            'reference' => $order->reference,
            'bc_number' => $order->bc_number,
            'order_date' => $order->order_date?->format('d/m/Y'),
            'order_date_raw' => $order->order_date?->format('Y-m-d'),
            'supplier_id' => $order->supplier_id,
            'fournisseur' => $order->supplier?->name,
            'designation' => $order->designation,
            'article_ref' => $order->article_ref,
            'unit' => $order->unit,
            'unit_price' => number_format((float) $order->unit_price, 2, '.', ''),
            'quantity' => (float) $order->quantity,
            'subtotal' => number_format($amounts['total_ttc'], 2, '.', ''),
            'montant' => number_format($amounts['total_ttc'], 2, '.', ''),
            'total_ht' => number_format($amounts['total_ht'], 2, '.', ''),
            'tva' => number_format($amounts['tva'], 2, '.', ''),
            'total_ttc' => number_format($amounts['total_ttc'], 2, '.', ''),
            'montant_paye' => number_format($montantPaye, 2, '.', ''),
            'solde' => number_format($solde, 2, '.', ''),
            'reliquat' => number_format($reliquat, 2, '.', ''),
            'reglement' => $order->reglement,
            'echeance' => $order->echeance,
            'city' => $order->city,
            'client_livre' => $order->client_livre,
            'chauffeur' => $order->chauffeur,
            'matricule' => $order->matricule,
            'status' => $order->status,
            'payments' => $order->paymentAllocations
                ->filter(fn ($allocation) => $allocation->payment)
                ->map(fn ($allocation) => [
                    'id' => $allocation->id,
                    'reference' => $allocation->payment->reference,
                    'payment_date' => $allocation->payment->payment_date?->format('d/m/Y'),
                    'reglement' => $allocation->payment->reglement,
                    'numero' => $allocation->payment->numero,
                    'banque' => $allocation->payment->banque,
                    'nom_tire' => $allocation->payment->nom_tire,
                    'amount' => number_format((float) $allocation->amount, 2, '.', ''),
                    'tresorerie' => $allocation->payment->tresorerie
                        ? trim((string) $allocation->payment->tresorerie)
                        : null,
                    'statut' => $allocation->payment->statut,
                ])->values()->all(),
            'items' => $order->items->map(fn ($i) => [
                'id' => $i->id,
                'product_id' => $i->product_id,
                'article_ref' => $i->article_ref,
                'description' => $i->description,
                'unit' => $i->unit,
                'quantity' => (float) $i->quantity,
                'unit_price' => number_format((float) $i->unit_price, 2, '.', ''),
                'total' => number_format((float) $i->total, 2, '.', ''),
            ])->values()->all(),
        ];
    }
}
