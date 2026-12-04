<?php

use App\Models\Permission;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /** @return array<int, string> */
    private function slugs(string $base): array
    {
        return [$base, $base.'.saisir', $base.'.imprimer', $base.'.supprimer'];
    }

    private function ensure(array $slugs, string $module): array
    {
        foreach ($slugs as $slug) {
            Permission::firstOrCreate(
                ['slug' => $slug],
                ['name' => str_replace(['nav.', '.'], ['', ' — '], $slug), 'module' => $module]
            );
        }

        return Permission::query()->whereIn('slug', $slugs)->pluck('id')->all();
    }

    public function up(): void
    {
        // Analyse financière fournisseurs : accordée aux utilisateurs du module Fournisseur.
        $analysisIds = $this->ensure($this->slugs('nav.fournisseurs.analyse-financiere'), 'fournisseurs');

        User::query()
            ->whereHas('permissions', function ($q) {
                $q->where('slug', 'nav.fournisseurs')
                    ->orWhere('slug', 'like', 'nav.fournisseurs.%');
            })
            ->chunkById(100, function ($users) use ($analysisIds) {
                foreach ($users as $user) {
                    $user->permissions()->syncWithoutDetaching($analysisIds);
                }
            });

        // Rentabilité : donnée sensible, accordée seulement aux utilisateurs qui gèrent
        // déjà les charges ou les autorisations (à ajuster ensuite dans la matrice).
        $profitIds = $this->ensure($this->slugs('nav.monetaire.rentabilite'), 'monetaire');

        User::query()
            ->whereHas('permissions', function ($q) {
                $q->whereIn('slug', ['nav.monetaire.charges', 'nav.configuration.autorisations']);
            })
            ->chunkById(100, function ($users) use ($profitIds) {
                foreach ($users as $user) {
                    $user->permissions()->syncWithoutDetaching($profitIds);
                }
            });
    }

    public function down(): void
    {
        Permission::query()
            ->whereIn('slug', array_merge(
                $this->slugs('nav.fournisseurs.analyse-financiere'),
                $this->slugs('nav.monetaire.rentabilite'),
            ))
            ->delete();
    }
};
