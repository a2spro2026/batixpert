import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { firstAllowedPath } from '../lib/access';

export default function RequirePerm({ perm, children }) {
    const { can, loading } = useAuth();
    if (loading) return null;
    if (!perm || can(perm)) return children;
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
