import { ArrowLeftRight, Banknote, ClipboardList, Scale, ShoppingCart, Truck } from 'lucide-react';

// Anciens onglets masqués en attendant la validation du nouvel espace (voir aussi PartnerMenu.php).
export const LEGACY_PORTAL_VISIBLE = false;

const flow = (key, label, short, icon) => ({
    id: key,
    label,
    icon,
    pages: [
        { to: `/portal/${key}/etat`, path: `${key}/etat`, label: `Et/${short}`, icon: ClipboardList, perm: `gestion.${key}.etat`, flow: key, view: 'operations' },
        { to: `/portal/${key}/reglements`, path: `${key}/reglements`, label: `R/${short}`, icon: Banknote, perm: `gestion.${key}.reglements`, flow: key, view: 'reglements' },
        { to: `/portal/${key}/balance`, path: `${key}/balance`, label: 'Balance', icon: Scale, perm: `gestion.${key}.balance`, flow: key, view: 'balance' },
    ],
});

export const PARTNER_SECTIONS = [
    flow('achats', 'Achats', 'Ach', Truck),
    {
        id: 'stock',
        label: 'Mouvement stock',
        icon: ArrowLeftRight,
        single: true,
        pages: [{ to: '/portal/stock', path: 'stock', label: 'Mouvement stock', icon: ArrowLeftRight, perm: 'gestion.stock', view: 'stock' }],
    },
    flow('ventes', 'Ventes', 'Ven', ShoppingCart),
];

export const PARTNER_PAGES = PARTNER_SECTIONS.flatMap((section) => section.pages);

export function partnerCan(user, perm, action = 'voir') {
    const perms = user?.permissions || [];
    return perms.includes(perm) && (action === 'voir' || perms.includes(`${perm}.${action}`));
}
