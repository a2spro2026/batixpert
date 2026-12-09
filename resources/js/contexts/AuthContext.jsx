import { createContext, useContext, useEffect, useState } from 'react';
import api, { invalidateApiCache } from '../lib/api';
import { authStorage } from '../lib/authStorage';

export const AuthContext = createContext();

const STATUT_LABELS = {
    Gerant: 'Gérant',
    Assistant: 'Assistant(e)',
    Commercial: 'Commercial',
    Facturation: 'Facturation',
    Partenaire: 'Partenaire',
};

function mergeUserWithStatut(userData) {
    const statut = authStorage.get('batixpert_statut');
    if (!statut) {
        return userData;
    }

    return {
        ...userData,
        statut,
        statut_label: STATUT_LABELS[statut] || statut,
        title: STATUT_LABELS[statut] || userData.title,
    };
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        const saved = authStorage.get('batixpert_user');
        return saved ? JSON.parse(saved) : null;
    });
    const [loading, setLoading] = useState(
        () => !!authStorage.get('batixpert_token') && !authStorage.get('batixpert_user')
    );

    useEffect(() => {
        if (authStorage.get('batixpert_token')) {
            api.get('/user')
                .then((r) => {
                    const merged = mergeUserWithStatut(r.data);
                    setUser(merged);
                    authStorage.set('batixpert_user', JSON.stringify(merged));
                    if (!merged?.is_client_portal) {
                        try { localStorage.setItem('bx_staff', '1'); } catch {}
                    }
                })
                .catch(() => {
                    authStorage.clear();
                    // bx_staff reste : ce navigateur a déjà été identifié comme pro.
                    setUser(null);
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (loginValue, password, statut) => {
        const { data } = await api.post('/login', { login: loginValue, password, statut });
        authStorage.set('batixpert_token', data.token);
        authStorage.set('batixpert_user', JSON.stringify(data.user));
        if (statut) authStorage.set('batixpert_statut', statut);
        // Compte pro : ne pas compter les visites / clics sur le site vitrine.
        if (!data.user?.is_client_portal) {
            try { localStorage.setItem('bx_staff', '1'); } catch {}
        }
        setUser(data.user);
        return data.user;
    };

    const logout = async () => {
        try { await api.post('/logout'); } catch {}
        invalidateApiCache();
        authStorage.clear();
        // On conserve bx_staff : le compte pro ne doit jamais être compté
        // comme visiteur du site, même après déconnexion sur ce navigateur.
        setUser(null);
    };

    const refreshUser = async () => {
        const { data } = await api.get('/user');
        const merged = mergeUserWithStatut(data);
        setUser(merged);
        authStorage.set('batixpert_user', JSON.stringify(merged));
        return merged;
    };

    const can = (permission) => {
        if (!permission) return false;
        if (user?.is_client_portal) return false;
        // Matrice Autorisations = seule source de vérité (y compris admin).
        return !!user?.permissions?.includes(permission);
    };

    /** Accès page : voir | saisir | imprimer | supprimer (voir = perm de base). */
    const canAccess = (basePerm, action = 'voir') => {
        if (!basePerm) return false;
        const slug = action === 'voir' ? basePerm : `${basePerm}.${action}`;
        if (action === 'voir') return can(slug);
        return can(basePerm) && can(slug);
    };

    const isClientPortal = !!user?.is_client_portal;

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, refreshUser, can, canAccess, isClientPortal }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
