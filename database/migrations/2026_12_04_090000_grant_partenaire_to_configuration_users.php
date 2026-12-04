<?php

use App\Models\Permission;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;

/**
 * Le sous-menu Partenaire n'apparaît que si la permission est cochée.
 * Les comptes déjà configurés avant cette entrée ne l'ont pas reçue.
 */
return new class extends Migration
{
    public function up(): void
    {
        $slugs = [
            'nav.configuration.partenaires',
            'nav.configuration.partenaires.saisir',
            'nav.configuration.partenaires.imprimer',
            'nav.configuration.partenaires.supprimer',
        ];

        foreach ($slugs as $slug) {
            Permission::firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => str_replace(['nav.', '.'], ['', ' — '], $slug),
                    'module' => 'configuration',
                ]
            );
        }

        $ids = Permission::query()->whereIn('slug', $slugs)->pluck('id')->all();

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
        //
    }
};
