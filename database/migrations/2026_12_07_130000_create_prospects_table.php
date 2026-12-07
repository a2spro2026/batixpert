<?php

use App\Models\Permission;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** @return array<int, string> */
    private function slugs(): array
    {
        $base = 'nav.clients.prospection';

        return [$base, $base.'.saisir', $base.'.imprimer', $base.'.supprimer'];
    }

    public function up(): void
    {
        Schema::create('prospects', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            // rev = revendeur · entr = entrepreneur · promo = promoteur · clt_div = client divers (particulier…)
            $table->string('type', 20)->default('clt_div');
            $table->string('city')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('email')->nullable();
            $table->text('message')->nullable();
            // en_attente | refuse | valide
            $table->string('status', 20)->default('en_attente');
            $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('handled_at')->nullable();
            $table->string('source', 30)->default('site');
            $table->timestamps();

            $table->index('status');
        });

        $ids = [];
        foreach ($this->slugs() as $slug) {
            $ids[] = Permission::firstOrCreate(
                ['slug' => $slug],
                ['name' => str_replace(['nav.', '.'], ['', ' — '], $slug), 'module' => 'clients']
            )->id;
        }

        // Accordée aux utilisateurs qui gèrent déjà les relances clients (à ajuster dans la matrice).
        User::query()
            ->whereHas('permissions', fn ($q) => $q->where('slug', 'nav.clients.relance'))
            ->chunkById(100, function ($users) use ($ids) {
                foreach ($users as $user) {
                    $user->permissions()->syncWithoutDetaching($ids);
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('prospects');
        Permission::query()->whereIn('slug', $this->slugs())->delete();
    }
};
