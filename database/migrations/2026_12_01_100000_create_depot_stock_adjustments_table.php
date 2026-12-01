<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('depot_stock_adjustments', function (Blueprint $table) {
            $table->id();
            $table->string('depot', 32);
            $table->string('article_key', 191);
            $table->string('article_reference', 100)->nullable();
            $table->string('designation', 255)->nullable();
            $table->decimal('qty_adjust', 12, 3)->default(0);
            $table->timestamps();

            $table->unique(['depot', 'article_key']);
            $table->index('depot');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('depot_stock_adjustments');
    }
};
