<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Permission;
use App\Models\User;
use App\Support\AuthorizationMenu;
use App\Support\PartnerMenu;
use Illuminate\Http\Request;

class UserAuthorizationApiController extends Controller
{
    public function menu()
    {
        return response()->json([
            'data' => AuthorizationMenu::sections(),
        ]);
    }

    public function index()
    {
        $users = User::with(['permissions', 'role'])
            ->orderBy('id')
            ->get()
            ->map(fn (User $user) => $this->formatUserAuthorizations($user));

        $partners = Client::query()
            ->whereNotNull('portal_login')
            ->orderBy('name')
            ->get()
            ->map(fn (Client $client) => $this->formatPartner($client));

        return response()->json([
            'data' => $users->concat($partners)->values(),
            'meta' => ['partner_sections' => PartnerMenu::gestionSections()],
        ]);
    }

    public function updatePartner(Request $request, Client $client)
    {
        if (! filled($client->portal_login)) {
            return response()->json(['message' => 'Ce client n’a pas d’accès partenaire.'], 422);
        }

        $validated = $request->validate([
            'permissions' => 'nullable|array',
            'permissions.*' => 'string',
        ]);

        $slugs = collect($validated['permissions'] ?? [])->unique()->values();
        if ($slugs->diff(PartnerMenu::gestionSlugs())->isNotEmpty()) {
            return response()->json(['message' => 'Autorisation invalide.'], 422);
        }

        $client->update([
            'portal_permissions' => [...PartnerMenu::onlyLegacy($client->portal_permissions), ...$slugs->all()],
        ]);

        return response()->json([
            'message' => 'Autorisations enregistrées.',
            'data' => $this->formatPartner($client->fresh()),
        ]);
    }

    private function formatPartner(Client $client): array
    {
        $permissions = PartnerMenu::onlyGestion($client->portal_permissions);

        return [
            // Identifiant préfixé : un partenaire et un utilisateur peuvent avoir le même numéro.
            'id' => 'p-'.$client->id,
            'partner_id' => $client->id,
            'is_partner' => true,
            'name' => $client->name,
            'statut' => 'Partenaire',
            'statut_label' => 'Partenaire',
            'is_active' => (bool) $client->portal_enabled,
            'permissions' => $permissions,
            'role_permissions' => [],
            'effective_permissions' => $permissions,
        ];
    }

    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'permissions' => 'nullable|array',
            'permissions.*' => 'string',
        ]);

        $slugs = collect($validated['permissions'] ?? [])
            ->filter()
            ->unique()
            ->values();

        $allowed = collect(AuthorizationMenu::allPermissionSlugs());
        $invalid = $slugs->diff($allowed);
        if ($invalid->isNotEmpty()) {
            return response()->json(['message' => 'Autorisation invalide.'], 422);
        }

        $permissionIds = $slugs->map(function (string $slug) {
            $module = explode('.', str_replace('nav.', '', $slug))[0] ?? 'navigation';

            return Permission::firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => str_replace(['nav.', '.'], ['', ' — '], $slug),
                    'module' => $module,
                ]
            )->id;
        })->all();

        $user->permissions()->sync($permissionIds);

        return response()->json([
            'message' => 'Autorisations enregistrées.',
            'data' => $this->formatUserAuthorizations($user->fresh(['permissions', 'role'])),
        ]);
    }

    private function formatUserAuthorizations(User $user): array
    {
        $direct = $user->permissions->pluck('slug')->values()->all();
        $role = $user->role?->permissions()->pluck('slug')->all() ?? [];

        return [
            'id' => $user->id,
            'name' => $user->name,
            'statut' => $user->statut,
            'statut_label' => UserApiController::STATUTS[$user->statut] ?? $user->statut,
            'is_active' => (bool) $user->is_active,
            'permissions' => $direct,
            'role_permissions' => $role,
            'effective_permissions' => collect($direct)->merge($role)->unique()->values()->all(),
        ];
    }
}
