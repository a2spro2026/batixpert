import { usePageAccess } from '../hooks/usePageAccess';

/**
 * Affiche les enfants seulement si l'action est autorisée sur la page courante.
 * action: 'saisir' | 'imprimer' | 'supprimer' | 'voir'
 */
export default function AccessGate({ action = 'saisir', children, fallback = null }) {
    const access = usePageAccess();
    const allowed = action === 'voir'
        ? access.canView
        : action === 'imprimer'
            ? access.canImprimer
            : action === 'supprimer'
                ? access.canSupprimer
                : access.canSaisir;

    return allowed ? children : fallback;
}
