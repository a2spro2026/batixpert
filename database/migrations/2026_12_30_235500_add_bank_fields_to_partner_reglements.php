<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Détails bancaires des règlements partenaire (chèque, effet, virement). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('partner_reglements', function (Blueprint $table) {
            $table->string('numero_piece', 50)->nullable()->after('mode');
            $table->string('banque', 100)->nullable()->after('numero_piece');
            $table->string('tire', 150)->nullable()->after('banque');
            $table->date('date_echeance')->nullable()->after('tire');
        });
    }

    public function down(): void
    {
        Schema::table('partner_reglements', function (Blueprint $table) {
            $table->dropColumn(['numero_piece', 'banque', 'tire', 'date_echeance']);
        });
    }
};
