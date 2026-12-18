<?php

use App\Models\Permission;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;

/**
 * Les admins créés après la sync initiale (ex. yahya) avaient le rôle
 * administrateur mais 0 lignes dans permission_user → « Aucune page autorisée ».
 */
return new class extends Migration
{
    public function up(): void
    {
        $permissionIds = Permission::query()->pluck('id');
        if ($permissionIds->isEmpty()) {
            return;
        }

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
