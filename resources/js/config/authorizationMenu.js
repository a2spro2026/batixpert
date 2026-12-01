import { navigation } from './navigation';

/** Accès CRUD par page (Voir = perm de base menu). */
export const ACCESS_ACTIONS = [
    { key: 'voir', label: 'Voir' },
    { key: 'saisir', label: 'Saisir' },
    { key: 'imprimer', label: 'Imprimer' },
    { key: 'supprimer', label: 'Supprimer' },
];

export function actionPerm(basePerm, actionKey) {
    if (!basePerm) return '';
    return actionKey === 'voir' ? basePerm : `${basePerm}.${actionKey}`;
}

export const authorizationSections = navigation.map((section) => ({
    id: section.id,
    label: section.label,
    perm: section.perm,
    children: (section.children || []).map((child) => ({
        label: child.label,
        perm: child.perm,
        to: child.to,
    })),
}));

/** Lignes affichées dans la matrice (page = enfant, ou section seule). */
export function authorizationRows() {
    const rows = [];
    authorizationSections.forEach((section) => {
        if (section.children?.length) {
            section.children.forEach((child) => {
                rows.push({
                    sectionId: section.id,
                    sectionLabel: section.label,
                    sectionPerm: section.perm,
                    label: child.label,
                    perm: child.perm,
                });
            });
        } else {
            rows.push({
                sectionId: section.id,
                sectionLabel: section.label,
                sectionPerm: section.perm,
                label: section.label,
                perm: section.perm,
            });
        }
    });
    return rows;
}

export function allAuthorizationPerms() {
    const slugs = new Set();
    authorizationSections.forEach((section) => {
        if (section.perm) slugs.add(section.perm);
        const targets = section.children?.length
            ? section.children
            : [{ perm: section.perm }];
        targets.forEach((item) => {
            if (!item?.perm) return;
            ACCESS_ACTIONS.forEach((action) => {
                slugs.add(actionPerm(item.perm, action.key));
            });
        });
    });
    return [...slugs];
}
