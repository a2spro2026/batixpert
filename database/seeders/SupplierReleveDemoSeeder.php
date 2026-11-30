<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use App\Models\SupplierPaymentAllocation;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Données locales pour tester le relevé fournisseur (multi clients livrés).
 */
class SupplierReleveDemoSeeder extends Seeder
{
    public function run(): void
    {
        $userId = User::query()->value('id');

        $supplier = Supplier::firstOrCreate(
            ['name' => 'Matériaux du Nord'],
            [
                'contact_person' => 'Karim Bennani',
                'email' => 'ventes@materiauxnord.ma',
                'phone' => '0537000000',
                'city' => 'Rabat',
                'payment_terms' => '30 jours',
                'status' => 'actif',
                'initial_balance' => 0,
            ]
        );

        $clients = [
            ['name' => 'Chantier Casa Anfa', 'city' => 'Casablanca'],
            ['name' => 'Résidence Atlas', 'city' => 'Rabat'],
            ['name' => 'Villa Témara', 'city' => 'Témara'],
            ['name' => 'Immeuble Marina', 'city' => 'Mohammedia'],
            ['name' => 'Projet Bouskoura', 'city' => 'Bouskoura'],
        ];

        foreach ($clients as $c) {
            Client::firstOrCreate(
                ['name' => $c['name']],
                [
                    'contact_person' => 'Contact '.$c['name'],
                    'email' => strtolower(str_replace(' ', '.', $c['name'])).'@demo.local',
                    'phone' => '06'.random_int(10000000, 99999999),
                    'city' => $c['city'],
                    'status' => 'actif',
                ]
            );
        }

        $orders = [];
        $i = 1;
        foreach ($clients as $index => $c) {
            for ($n = 0; $n < 2; $n++) {
                $ref = sprintf('BA-DEMO-%03d', $i);
                $qty = 10 + ($index * 3) + $n;
                $pu = 120 + ($index * 15);
                $ht = round($qty * $pu, 2);
                $ttc = $ht;
                $date = now()->subDays(40 - ($i * 3))->toDateString();

                $order = PurchaseOrder::updateOrCreate(
                    ['reference' => $ref],
                    [
                        'order_date' => $date,
                        'supplier_id' => $supplier->id,
                        'designation' => 'Livraison ciment '.$c['name'],
                        'article_ref' => 'CIM-001',
                        'unit' => 'T',
                        'unit_price' => $pu,
                        'quantity' => $qty,
                        'subtotal' => $ht,
                        'reglement' => 'Chèque',
                        'echeance' => now()->addDays(30)->format('d/m/Y'),
                        'city' => $c['city'],
                        'client_livre' => $c['name'],
                        'chauffeur' => 'Demo Chauffeur',
                        'total_ht' => $ht,
                        'tva' => 0,
                        'total_ttc' => $ttc,
                        'montant_paye' => 0,
                        'status' => 'valide',
                        'user_id' => $userId,
                    ]
                );

                PurchaseOrderItem::updateOrCreate(
                    [
                        'purchase_order_id' => $order->id,
                        'article_ref' => 'CIM-001',
                    ],
                    [
                        'description' => 'Ciment CPJ 45',
                        'unit' => 'T',
                        'quantity' => $qty,
                        'unit_price' => $pu,
                        'total' => $ttc,
                    ]
                );

                $orders[] = $order;
                $i++;
            }
        }

        // 3 règlements alloués sur différents clients livrés
        $paymentSpecs = [
            ['ref' => 'REG-DEMO-001', 'days' => 25, 'orderIndexes' => [0, 1], 'statut' => 'Payé'],
            ['ref' => 'REG-DEMO-002', 'days' => 18, 'orderIndexes' => [2, 3], 'statut' => 'Inst'],
            ['ref' => 'REG-DEMO-003', 'days' => 10, 'orderIndexes' => [4, 5, 6], 'statut' => 'Imp'],
        ];

        foreach ($paymentSpecs as $pIndex => $spec) {
            $targets = collect($spec['orderIndexes'])
                ->map(fn ($idx) => $orders[$idx] ?? null)
                ->filter();

            if ($targets->isEmpty()) {
                continue;
            }

            $amount = round($targets->sum(fn ($o) => (float) $o->total_ttc) * 0.4, 2);
            $payment = SupplierPayment::updateOrCreate(
                ['reference' => $spec['ref']],
                [
                    'payment_date' => now()->subDays($spec['days'])->toDateString(),
                    'supplier_id' => $supplier->id,
                    'reglement' => 'Chèque',
                    'numero' => sprintf('CHQ-%04d', 7000 + $pIndex),
                    'banque' => 'BMCE',
                    'nom_tire' => 'Matériaux du Nord',
                    'montant' => $amount,
                    'date_decaissement' => now()->addDays(15 - $pIndex)->toDateString(),
                    'total_ttc' => $amount,
                    'solde_ttc' => 0,
                    'statut' => $spec['statut'],
                    'user_id' => $userId,
                    'remarque' => 'Demo relevé multi clients',
                ]
            );

            SupplierPaymentAllocation::where('supplier_payment_id', $payment->id)->delete();
            $share = round($amount / $targets->count(), 2);
            $allocated = 0.0;
            foreach ($targets->values() as $tIndex => $order) {
                $line = $tIndex === $targets->count() - 1
                    ? round($amount - $allocated, 2)
                    : $share;
                $allocated += $line;
                SupplierPaymentAllocation::create([
                    'supplier_payment_id' => $payment->id,
                    'purchase_order_id' => $order->id,
                    'amount' => $line,
                    'action' => 'partiel',
                ]);
                $order->update([
                    'montant_paye' => round((float) $order->montant_paye + $line, 2),
                ]);
            }
        }

        $this->command?->info('Demo relevé OK : fournisseur « Matériaux du Nord », 5 clients livrés, 10 bons, 3 règlements.');
    }
}
