import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { EXIT_KEY, SPLASH_KEY, writeGateFlag } from '../lib/appGate';

const STATUTS = [
    { value: 'Gerant', label: 'Gérant' },
    { value: 'Assistant', label: 'Assistant(e)' },
    { value: 'Commercial', label: 'Commercial' },
    { value: 'Facturation', label: 'Facturation' },
    { value: 'Partenaire', label: 'Partenaire' },
];

function isStandalonePwa() {
    try {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true
        );
    } catch {
        return false;
    }
}

/**
 * /app/login
 * - Navigateur (site) → panneau Espace pro sur la vitrine `/?login=1`
 * - PWA installée → formulaire in-app (pas de vitrine en standalone)
 */
export default function Login({ redirectTo = null, heading = 'Connexion' }) {
    const { user, loading, login } = useAuth();
    const navigate = useNavigate();
    const [statut, setStatut] = useState('');
    const [loginValue, setLoginValue] = useState('');
    const [password, setPassword] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [standalone] = useState(() => !!redirectTo || isStandalonePwa());
    const targetFor = (u) => (u?.is_client_portal ? '/portal' : redirectTo || '/');

    useEffect(() => {
        if (standalone) return;
        const token = sessionStorage.getItem('batixpert_token');
        window.location.replace(token ? '/app/' : '/?login=1');
    }, [standalone]);

    useEffect(() => {
        if (!standalone) return;
        if (!loading && user) {
            writeGateFlag(SPLASH_KEY, true);
            writeGateFlag(EXIT_KEY, false);
            navigate(targetFor(user), { replace: true });
        }
    }, [standalone, loading, user, navigate]);

    if (!standalone) {
        return (
            <div className="min-h-[100dvh] flex items-center justify-center bg-slate-950 text-slate-300 text-sm">
                Redirection…
            </div>
        );
    }

    if (loading) {
        return (
            <div className="min-h-[100dvh] flex items-center justify-center bg-[#0f1b3a]">
                <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (user) {
        return <Navigate to={targetFor(user)} replace />;
    }

    const onSubmit = async (e) => {
        e.preventDefault();
        const next = {};
        if (!statut) next.statut = 'Veuillez choisir un statut.';
        if (!loginValue.trim()) next.login = 'Veuillez saisir votre login.';
        if (!password) next.password = 'Veuillez saisir votre mot de passe.';
        setFieldErrors(next);
        setError('');
        if (Object.keys(next).length) return;

        setSubmitting(true);
        try {
            const logged = await login(loginValue.trim(), password, statut);
            writeGateFlag(SPLASH_KEY, true);
            writeGateFlag(EXIT_KEY, false);
            navigate(targetFor(logged), { replace: true });
        } catch (err) {
            const msg =
                err?.response?.data?.message ||
                err?.response?.data?.errors?.login?.[0] ||
                'Identifiants incorrects.';
            setError(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const fieldClass = (name) =>
        `mt-1.5 w-full rounded-xl border bg-[#0b1228]/90 px-3.5 py-3 text-base sm:text-sm text-white outline-none transition ${
            fieldErrors[name]
                ? 'border-rose-400'
                : 'border-white/15 focus:border-orange-400/70'
        }`;

    return (
        <div className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden px-4 py-10">
            <img
                src="/icons/splash-bg-chantier.jpg"
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                draggable={false}
            />
            <div className="absolute inset-0 bg-[#0a1024]/55 backdrop-blur-[2px]" aria-hidden />

            <div className="relative z-10 w-full max-w-[400px] rounded-2xl border border-white/10 bg-[#0f172a]/92 shadow-2xl shadow-black/50 backdrop-blur-md">
                <div className="border-b border-white/10 px-6 pt-6 pb-4">
                    <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-sm font-bold text-white">
                            B
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-400">
                            Accès sécurisé
                        </span>
                    </div>
                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">{heading}</h1>
                </div>

                <form className="px-6 py-5 space-y-4" onSubmit={onSubmit} noValidate autoComplete="off">
                    {error ? (
                        <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                            {error}
                        </div>
                    ) : null}

                    <div>
                        <label htmlFor="app-statut" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                            Statut
                        </label>
                        <select
                            id="app-statut"
                            value={statut}
                            onChange={(e) => setStatut(e.target.value)}
                            className={fieldClass('statut')}
                        >
                            <option value="">— Choisir —</option>
                            {STATUTS.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                        {fieldErrors.statut ? (
                            <p className="mt-1 text-xs text-rose-300">{fieldErrors.statut}</p>
                        ) : null}
                    </div>

                    <div>
                        <label htmlFor="app-login" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                            Login
                        </label>
                        <input
                            id="app-login"
                            type="text"
                            value={loginValue}
                            onChange={(e) => setLoginValue(e.target.value)}
                            className={fieldClass('login')}
                            autoComplete="off"
                            maxLength={150}
                        />
                        {fieldErrors.login ? (
                            <p className="mt-1 text-xs text-rose-300">{fieldErrors.login}</p>
                        ) : null}
                    </div>

                    <div>
                        <label htmlFor="app-password" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                            Mot de passe
                        </label>
                        <input
                            id="app-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={fieldClass('password')}
                            autoComplete="new-password"
                            maxLength={150}
                        />
                        {fieldErrors.password ? (
                            <p className="mt-1 text-xs text-rose-300">{fieldErrors.password}</p>
                        ) : null}
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-1 w-full rounded-xl bg-orange-500 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-950/40 transition hover:bg-orange-400 disabled:cursor-wait disabled:opacity-65"
                    >
                        {submitting ? 'Connexion…' : 'Se connecter'}
                    </button>
                </form>
            </div>
        </div>
    );
}
