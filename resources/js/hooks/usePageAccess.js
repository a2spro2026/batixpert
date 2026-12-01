import { createContext, useContext } from 'react';
import { useAuth } from '../contexts/AuthContext';

export const PageAccessContext = createContext({
    perm: null,
    canView: true,
    canSaisir: true,
    canImprimer: true,
    canSupprimer: true,
});

export function usePageAccess() {
    return useContext(PageAccessContext);
}

export function buildPageAccess(canAccess, perm) {
    if (!perm) {
        return {
            perm: null,
            canView: true,
            canSaisir: true,
            canImprimer: true,
            canSupprimer: true,
        };
    }
    return {
        perm,
        canView: canAccess(perm, 'voir'),
        canSaisir: canAccess(perm, 'saisir'),
        canImprimer: canAccess(perm, 'imprimer'),
        canSupprimer: canAccess(perm, 'supprimer'),
    };
}

/** Raccourci : droits de la page courante (fournis par RequirePerm). */
export function useAuthPageAccess(perm) {
    const { canAccess } = useAuth();
    const ctx = usePageAccess();
    if (perm) return buildPageAccess(canAccess, perm);
    return ctx;
}
