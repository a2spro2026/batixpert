<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Bons partenaire à plusieurs lignes, avec règlements rattachés au bon. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('partner_products', function (Blueprint $table) {
            $table->string('reference', 60)->nullable()->after('client_id');
        });

        Schema::create('partner_operation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('partner_operation_id')->constrained('partner_operations')->cascadeOnDelete();
            $table->foreignId('partner_product_id')->constrained('partner_products')->cascadeOnDelete();
            $table->decimal('quantite', 14, 3);
            $table->decimal('prix_unitaire', 14, 2);
            $table->decimal('sous_total', 16, 2);
        });

        DB::table('partner_operation_items')->insertUsing(
            ['partner_operation_id', 'partner_product_id', 'quantite', 'prix_unitaire', 'sous_total'],
            DB::table('partner_operations')->select('id', 'partner_product_id', 'quantite', 'prix_unitaire', 'montant')
        );

        Schema::table('partner_operations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('partner_product_id');
            $table->dropColumn(['quantite', 'prix_unitaire']);
        });
        Schema::table('partner_operations', function (Blueprint $table) {
            $table->string('reference', 50)->change();
        });

        Schema::table('partner_reglements', function (Blueprint $table) {
            $table->foreignId('partner_operation_id')->nullable()->after('type')
                ->constrained('partner_operations')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('partner_reglements', function (Blueprint $table) {
            $table->dropConstrainedForeignId('partner_operation_id');
        });
        Schema::table('partner_operations', function (Blueprint $table) {
            $table->unsignedBigInteger('partner_product_id')->nullable();
            $table->decimal('quantite', 14, 3)->default(0);
            $table->decimal('prix_unitaire', 14, 2)->default(0);
        });
        foreach (DB::table('partner_operation_items')->orderByDesc('id')->get() as $item) {
            DB::table('partner_operations')->where('id', $item->partner_operation_id)->update([
                'partner_product_id' => $item->partner_product_id,
                'quantite' => $item->quantite,
                'prix_unitaire' => $item->prix_unitaire,
            ]);
        }
        Schema::table('partner_operations', function (Blueprint $table) {
            $table->foreign('partner_product_id')->references('id')->on('partner_products')->cascadeOnDelete();
        });
        Schema::dropIfExists('partner_operation_items');
        Schema::table('partner_products', function (Blueprint $table) {
            $table->dropColumn('reference');
        });
    }
};
