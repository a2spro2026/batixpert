<?php

namespace App\Support;

use App\Models\ClientPayment;

class PartnerMenu
{
    /** Anciens onglets (données admin du client) masqués en attendant la validation du nouvel espace. */
    public const LEGACY_VISIBLE = false;

    private const ALL_ACTIONS = ['voir', 'saisir', 'imprimer', 'supprimer'];

    private const READ_ACTIONS = ['voir', 'imprimer'];

    /** Gestion indépendante du partenaire, réglée depuis Configuration → Autorisations. */
    public static function gestionSections(): array
    {
        $flow = fn (string $key, string $label, string $short, string $word) => [
            'id' => "gestion-{$key}",
            'label' => $label,
            'children' => [
                ['label' => "Et/{$short} — État {$word}", 'perm' => "gestion.{$key}.etat", 'actions' => self::ALL_ACTIONS],
                ['label' => "R/{$short} — Règlement {$word}", 'perm' => "gestion.{$key}.reglements", 'actions' => ['voir', 'saisir', 'supprimer']],
                ['label' => 'Balance', 'perm' => "gestion.{$key}.balance", 'actions' => self::READ_ACTIONS],
            ],
        ];

        return [
            $flow('achats', 'Achats', 'Ach', 'achat'),
            [
                'id' => 'gestion-stock',
                'label' => 'Mouvement stock',
                'children' => [
                    ['label' => 'Mouvement stock', 'perm' => 'gestion.stock', 'actions' => self::READ_ACTIONS],
                ],
            ],
            $flow('ventes', 'Ventes', 'Ven', 'vente'),
        ];
    }

    public static function gestionSlugs(): array
    {
        $slugs = [];
        foreach (self::gestionSections() as $section) {
            foreach ($section['children'] as $page) {
                foreach ($page['actions'] as $action) {
                    $slugs[] = AuthorizationMenu::actionSlug($page['perm'], $action);
                }
            }
        }

        return $slugs;
    }

    /** @return array<int, string> */
    public static function onlyGestion(?array $permissions): array
    {
        return array_values(array_intersect($permissions ?? [], self::gestionSlugs()));
    }

    /** @return array<int, string> */
    public static function onlyLegacy(?array $permissions): array
    {
        return array_values(array_intersect($permissions ?? [], self::slugs()));
    }

    public static function sections(): array
    {
        return [
            ['slug' => 'portal.orders', 'label' => 'Bon de vente'],
            ['slug' => 'portal.payments', 'label' => 'Règlement'],
            ['slug' => 'portal.balance', 'label' => 'Balance'],
            ['slug' => 'portal.releve', 'label' => 'Relevé de compte'],
        ];
    }

    public static function slugs(): array
    {
        return array_column(self::sections(), 'slug');
    }

    /** Libellés cochables : coffres connus, plus toute trésorerie déjà saisie sur un règlement. */
    public static function treasuries(): array
    {
        $labels = ['Caisse', 'Cmpt Pers', 'Cmpt Ste'];
        $seen = [];
        foreach ($labels as $label) {
            $seen[mb_strtoupper($label)] = true;
        }

        $extra = ClientPayment::query()
            ->whereNotNull('tresorerie')
            ->where('tresorerie', '!=', '')
            ->distinct()
            ->orderBy('tresorerie')
            ->pluck('tresorerie');

        foreach ($extra as $name) {
            $label = mb_strtoupper(trim((string) $name));
            if ($label === '' || isset($seen[$label])) {
                continue;
            }
            $seen[$label] = true;
            $labels[] = $label;
        }

        return $labels;
    }
}
