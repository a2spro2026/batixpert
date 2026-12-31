<?php

use App\Models\Permission;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;

/** Sous-menu Configuration → App, accordé aux comptes qui ont déjà accès à Configuration. */
return new class extends Migration
{
    private const SLUGS = [
        'nav.configuration.app',
        'nav.configuration.app.saisir',
        'nav.configuration.app.imprimer',
        'nav.configuration.app.supprimer',
    ];

    public function up(): void
    {
        foreach (self::SLUGS as $slug) {
            Permission::firstOrCreate(
                ['slug' => $slug],
                ['name' => str_replace(['nav.', '.'], ['', ' — '], $slug), 'module' => 'configuration']
            );
        }

        $ids = Permission::query()->whereIn('slug', self::SLUGS)->pluck('id')->all();

        User::query()
            ->whereHas('permissions', function ($q) {
                $q->where('slug', 'nav.configuration')
                    ->orWhere('slug', 'like', 'nav.configuration.%');
            })
            ->chunkById(100, function ($users) use ($ids) {
                foreach ($users as $user) {
                    $user->permissions()->syncWithoutDetaching($ids);
                }
            });
    }

    public function down(): void
    {
        Permission::query()->whereIn('slug', self::SLUGS)->delete();
    }
};
