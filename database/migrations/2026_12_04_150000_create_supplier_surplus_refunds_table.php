<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supplier_surplus_refunds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_payment_id')->unique()->constrained()->cascadeOnDelete();
            $table->decimal('montant_attendu', 14, 2)->default(0);
            $table->decimal('montant_recu', 14, 2)->default(0);
            $table->date('date_demande')->nullable();
            $table->date('date_reception')->nullable();
            $table->string('remarque', 500)->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supplier_surplus_refunds');
    }
};
