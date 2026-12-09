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
        $base = 'nav.interaction.frequentation';

        return [
            'nav.interaction',
            $base,
            $base.'.saisir',
            $base.'.imprimer',
            $base.'.supprimer',
        ];
    }

    public function up(): void
    {
        Schema::create('site_daily_stats', function (Blueprint $table) {
            $table->id();
            $table->date('stat_date')->unique();
            $table->unsignedInteger('visits')->default(0);
            $table->unsignedInteger('pageviews')->default(0);
            $table->unsignedInteger('contact_clicks')->default(0);
            $table->unsignedInteger('espace_pro_clicks')->default(0);
            $table->timestamps();
        });

        $ids = [];
        foreach ($this->slugs() as $slug) {
            $ids[] = Permission::firstOrCreate(
                ['slug' => $slug],
                ['name' => str_replace(['nav.', '.'], ['', ' — '], $slug), 'module' => 'interaction']
            )->id;
        }

        // Accès par défaut aux utilisateurs qui voient déjà le tableau de bord.
        User::query()
            ->whereHas('permissions', fn ($q) => $q->where('slug', 'nav.dashboard'))
            ->chunkById(100, function ($users) use ($ids) {
                foreach ($users as $user) {
                    $user->permissions()->syncWithoutDetaching($ids);
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_daily_stats');
        Permission::query()->whereIn('slug', $this->slugs())->delete();
    }
};
