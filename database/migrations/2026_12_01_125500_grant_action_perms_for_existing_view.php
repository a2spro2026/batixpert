<?php

use App\Models\Permission;
use App\Models\User;
use App\Support\AuthorizationMenu;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        foreach (AuthorizationMenu::allPermissionSlugs() as $slug) {
            $module = explode('.', str_replace('nav.', '', $slug))[0] ?? 'navigation';
            Permission::firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => str_replace(['nav.', '.'], ['', ' — '], $slug),
                    'module' => $module,
                ]
            );
        }

        $pageBases = [];
        foreach (AuthorizationMenu::sections() as $section) {
            $targets = ! empty($section['children'])
                ? $section['children']
                : [['perm' => $section['perm'] ?? null]];
            foreach ($targets as $child) {
                if (! empty($child['perm'])) {
                    $pageBases[] = $child['perm'];
                }
            }
        }
        $pageBases = array_values(array_unique($pageBases));

        $permIds = Permission::query()->pluck('id', 'slug');

        User::query()->with('permissions')->chunkById(100, function ($users) use ($pageBases, $permIds) {
            foreach ($users as $user) {
                $slugs = $user->permissions->pluck('slug');
                $add = [];
                foreach ($pageBases as $base) {
                    if (! $slugs->contains($base)) {
                        continue;
                    }
                    // Ne pas écraser une grille déjà configurée (ex. Saisir décoché).
                    $hasAnyAction = collect(['saisir', 'imprimer', 'supprimer'])
                        ->contains(fn (string $action) => $slugs->contains($base.'.'.$action));
                    if ($hasAnyAction) {
                        continue;
                    }
                    foreach (['saisir', 'imprimer', 'supprimer'] as $action) {
                        $actionSlug = $base.'.'.$action;
                        if (isset($permIds[$actionSlug])) {
                            $add[] = $permIds[$actionSlug];
                        }
                    }
                }
                if ($add !== []) {
                    $user->permissions()->syncWithoutDetaching(array_values(array_unique($add)));
                }
            }
        });
    }

    public function down(): void
    {
        //
    }
};
