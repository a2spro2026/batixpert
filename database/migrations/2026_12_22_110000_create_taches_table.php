<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('taches', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();
            $table->date('tache_date');
            $table->string('titre');
            $table->text('description')->nullable();
            $table->string('concerne')->nullable();
            $table->string('statut', 20)->nullable();
            $table->decimal('montant', 14, 2)->default(0);
            $table->decimal('montant_paye', 14, 2)->default(0);
            $table->decimal('solde', 14, 2)->default(0);
            $table->string('type', 100)->nullable();
            $table->text('remarque')->nullable();
            $table->date('date_execution')->nullable();
            $table->date('date_encaissement')->nullable();
            $table->json('pieces_jointes')->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();

            $table->index('tache_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('taches');
    }
};
