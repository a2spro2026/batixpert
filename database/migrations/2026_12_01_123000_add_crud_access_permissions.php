<?php

use App\Models\Permission;
use App\Support\AuthorizationMenu;
use Illuminate\Database\Migrations\Migration;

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
    }

    public function down(): void
    {
        $actionSlugs = collect(AuthorizationMenu::allPermissionSlugs())
            ->filter(fn (string $slug) => str_ends_with($slug, '.saisir')
                || str_ends_with($slug, '.imprimer')
                || str_ends_with($slug, '.supprimer'))
            ->values()
            ->all();

        Permission::whereIn('slug', $actionSlugs)->delete();
    }
};
