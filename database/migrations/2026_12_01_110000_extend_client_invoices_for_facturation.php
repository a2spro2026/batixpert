<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('client_invoices', function (Blueprint $table) {
            $table->string('depot', 32)->nullable()->after('chantier_id');
            $table->string('client_name', 255)->nullable()->after('client_id');
            $table->string('invoice_type', 100)->nullable()->after('client_name');
            $table->string('ice', 100)->nullable()->after('invoice_type');
        });

        Schema::table('client_invoice_items', function (Blueprint $table) {
            $table->string('article_reference', 100)->nullable()->after('client_invoice_id');
            $table->decimal('remise', 12, 2)->default(0)->after('unit_price');
        });
    }

    public function down(): void
    {
        Schema::table('client_invoice_items', function (Blueprint $table) {
            $table->dropColumn(['article_reference', 'remise']);
        });

        Schema::table('client_invoices', function (Blueprint $table) {
            $table->dropColumn(['depot', 'client_name', 'invoice_type', 'ice']);
        });
    }
};
