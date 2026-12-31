<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Gestion indépendante de chaque partenaire : aucune table partagée avec le côté admin. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partner_products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->string('designation', 150);
            $table->decimal('stock_initial', 14, 3)->default(0);
            $table->timestamps();
            $table->unique(['client_id', 'designation']);
        });

        Schema::create('partner_operations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->string('type', 10);
            $table->unsignedInteger('numero');
            $table->string('reference', 20);
            $table->date('date');
            $table->string('tiers', 150);
            $table->foreignId('partner_product_id')->constrained('partner_products')->cascadeOnDelete();
            $table->decimal('quantite', 14, 3);
            $table->decimal('prix_unitaire', 14, 2);
            $table->decimal('montant', 16, 2);
            $table->timestamps();
            $table->unique(['client_id', 'type', 'numero']);
            $table->index(['client_id', 'type', 'date']);
        });

        Schema::create('partner_reglements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->string('type', 10);
            $table->unsignedInteger('numero');
            $table->string('reference', 20);
            $table->date('date');
            $table->string('tiers', 150);
            $table->decimal('montant', 16, 2);
            $table->string('mode', 20);
            $table->string('remarque', 500)->nullable();
            $table->timestamps();
            $table->unique(['client_id', 'type', 'numero']);
            $table->index(['client_id', 'type', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('partner_reglements');
        Schema::dropIfExists('partner_operations');
        Schema::dropIfExists('partner_products');
    }
};
