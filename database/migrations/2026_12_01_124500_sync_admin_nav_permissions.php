<?php

use App\Models\Permission;
use App\Models\User;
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

        $permissionIds = Permission::query()
            ->whereIn('slug', AuthorizationMenu::allPermissionSlugs())
            ->pluck('id');

        // Admins sans grille : recevoir toutes les autorisations pour que la matrice soit éditable.
        User::query()
            ->whereHas('role', fn ($q) => $q->where('slug', 'administrateur'))
            ->withCount('permissions')
            ->get()
            ->each(function (User $user) use ($permissionIds) {
                if ((int) $user->permissions_count === 0) {
                    $user->permissions()->sync($permissionIds);
                }
            });
    }

    public function down(): void
    {
        //
    }
};
