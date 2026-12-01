import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { firstAllowedPath } from '../lib/access';
import { PageAccessContext, buildPageAccess } from '../hooks/usePageAccess';

export default function RequirePerm({ perm, children }) {
    const { can, canAccess, loading } = useAuth();
    if (loading) return null;
    if (!perm || can(perm)) {
        const access = buildPageAccess(canAccess, perm);
        return (
            <PageAccessContext.Provider value={access}>
                {children}
            </PageAccessContext.Provider>
        );
    }
    const fallback = firstAllowedPath(can);
    if (fallback) return <Navigate to={fallback} replace />;
    return (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-sm text-slate-500">
            Accès non autorisé.
        </div>
    );
}

export function guard(perm, element) {
    return <RequirePerm perm={perm}>{element}</RequirePerm>;
}
