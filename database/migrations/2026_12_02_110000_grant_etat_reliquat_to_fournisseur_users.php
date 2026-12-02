<?php

use App\Models\Permission;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $bases = [
            'nav.fournisseurs.etat-reliquat',
            'nav.fournisseurs.etat-reliquat.saisir',
            'nav.fournisseurs.etat-reliquat.imprimer',
            'nav.fournisseurs.etat-reliquat.supprimer',
        ];

        foreach ($bases as $slug) {
            Permission::firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => str_replace(['nav.', '.'], ['', ' — '], $slug),
                    'module' => 'fournisseurs',
                ]
            );
        }

        $ids = Permission::query()->whereIn('slug', $bases)->pluck('id')->all();

        User::query()
            ->whereHas('permissions', function ($q) {
                $q->where('slug', 'nav.fournisseurs')
                    ->orWhere('slug', 'like', 'nav.fournisseurs.%');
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
