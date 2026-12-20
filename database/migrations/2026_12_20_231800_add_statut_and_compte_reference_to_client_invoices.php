<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('client_invoices', function (Blueprint $table) {
            $table->dropUnique(['reference']);
            $table->unique(['depot', 'reference']);
            $table->string('statut', 20)->nullable()->after('invoice_type');
        });
    }

    public function down(): void
    {
        Schema::table('client_invoices', function (Blueprint $table) {
            $table->dropUnique(['depot', 'reference']);
            $table->unique('reference');
            $table->dropColumn('statut');
        });
    }
};
