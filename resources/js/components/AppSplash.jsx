import { useEffect, useRef, useState } from 'react';
import {
    EXIT_EVENT,
    EXIT_KEY,
    SPLASH_KEY,
    WELCOME_KEY,
    isStandalonePwa,
    tryNativeClose,
    writeGateFlag,
    readGateFlag,
} from '../lib/appGate';

/**
 * Splash d'ouverture ERP (/app).
 * Fermer = window.close() au geste, SANS écran noir.
 * Si Android refuse la fermeture → les boutons restent (pas d’écran vide).
 */
export default function AppSplash({ children }) {
    const [visible, setVisible] = useState(() => !readGateFlag(SPLASH_KEY) && !readGateFlag(EXIT_KEY));
    const [fading, setFading] = useState(false);
    const [showActions, setShowActions] = useState(false);
    const closed = useRef(false);

    // Se déconnecter depuis l’ERP : tenter close ; sinon réafficher splash.
    useEffect(() => {
        const onExit = () => {
            tryNativeClose();
            writeGateFlag(EXIT_KEY, false);
            writeGateFlag(SPLASH_KEY, false);
            writeGateFlag(WELCOME_KEY, false);
            setFading(false);
            setVisible(true);
            setShowActions(true);
            closed.current = false;
            window.setTimeout(tryNativeClose, 30);
        };
        window.addEventListener(EXIT_EVENT, onExit);
        return () => window.removeEventListener(EXIT_EVENT, onExit);
    }, []);

    // Nettoyage éventuel d’un vieux flag exit → splash utilisable.
    useEffect(() => {
        if (!readGateFlag(EXIT_KEY)) return;
        writeGateFlag(EXIT_KEY, false);
        writeGateFlag(SPLASH_KEY, false);
        setVisible(true);
        setShowActions(true);
    }, []);

    const revealActions = () => {
        if (closed.current || showActions) return;
        setShowActions(true);
    };

    const dismissToLogin = (e) => {
        e.stopPropagation();
        if (closed.current) return;
        closed.current = true;
        writeGateFlag(EXIT_KEY, false);
        writeGateFlag(WELCOME_KEY, false);
        writeGateFlag(SPLASH_KEY, true);
        setFading(true);
        window.setTimeout(() => {
            setVisible(false);
            window.location.assign(isStandalonePwa() ? '/app/login' : '/?login=1');
        }, 280);
    };

    const openTaches = (e) => {
        e.stopPropagation();
        if (closed.current) return;
        closed.current = true;
        writeGateFlag(EXIT_KEY, false);
        writeGateFlag(WELCOME_KEY, false);
        writeGateFlag(SPLASH_KEY, true);
        // Le splash reste monté : sinon /app/ s'affiche et redirige vers la vitrine avant /app/taches.
        window.location.assign('/app/taches');
    };

    const onClose = (e) => {
        e.stopPropagation();
        e.preventDefault();
        // Close IMMÉDIAT au geste — rien d’autre avant.
        tryNativeClose();
        writeGateFlag(SPLASH_KEY, true);
        writeGateFlag(EXIT_KEY, false);
        writeGateFlag(WELCOME_KEY, false);
        // Léger fade, mais si on est encore là → réafficher les boutons (pas d’écran vide).
        setFading(true);
        closed.current = true;
        window.setTimeout(() => {
            tryNativeClose();
            try {
                if (document.visibilityState === 'hidden') return;
            } catch {
                /* ignore */
            }
            setFading(false);
            setShowActions(true);
            closed.current = false;
        }, 350);
    };

    if (visible) {
        return (
            <div
                className={`fixed inset-0 z-[9999] overflow-hidden transition-opacity duration-300 ${
                    fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                role="dialog"
                aria-label="Ouverture BatiXpert"
                onClick={revealActions}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') revealActions();
                }}
                style={{
                    height: '100dvh',
                    minHeight: '100svh',
                    paddingTop: 'env(safe-area-inset-top, 0px)',
                    paddingBottom: 'env(safe-area-inset-bottom, 0px)',
                }}
            >
                <img
                    src="/icons/splash-bg-chantier.jpg"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-center"
                    draggable={false}
                />
                <div className="absolute inset-0 bg-[#0f1b3a]/40" aria-hidden />

                <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 pb-10">
                    <img
                        src="/icons/icon-192.png"
                        alt="BatiXpert"
                        className="h-[6.75rem] w-[6.75rem] rounded-[1.5rem] shadow-[0_12px_40px_rgba(0,0,0,0.45),0_0_48px_rgba(249,115,22,0.28)] sm:h-[7.5rem] sm:w-[7.5rem] sm:rounded-[1.65rem]"
                        draggable={false}
                    />
                    <h1 className="mt-4 text-center text-[1.75rem] font-bold italic tracking-tight text-white sm:mt-5 sm:text-4xl">
                        Bati<span className="text-orange-500">X</span>pert
                    </h1>
                    <div className="mt-3 flex w-full max-w-[280px] items-center gap-3">
                        <span className="h-px flex-1 bg-orange-500/80" />
                        <p className="shrink-0 text-center text-[13px] font-medium italic tracking-wide text-slate-100 sm:text-sm">
                            Pilotez en toute Sécurité
                        </p>
                        <span className="h-px flex-1 bg-orange-500/80" />
                    </div>

                    <div
                        className={`mt-6 flex w-full max-w-[280px] flex-col gap-2.5 transition-all duration-300 ${
                            showActions
                                ? 'translate-y-0 opacity-100'
                                : 'pointer-events-none h-0 max-h-0 overflow-hidden opacity-0'
                        }`}
                        aria-hidden={!showActions}
                    >
                        <button
                            type="button"
                            onClick={dismissToLogin}
                            tabIndex={showActions ? 0 : -1}
                            className="w-full rounded-xl bg-orange-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-950/50 transition hover:bg-orange-400 active:scale-[0.98]"
                        >
                            Se connecter
                        </button>
                        <button
                            type="button"
                            onClick={openTaches}
                            tabIndex={showActions ? 0 : -1}
                            className="w-full rounded-xl bg-[#1e3a5f] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/30 ring-1 ring-orange-400/60 transition hover:bg-[#25497a] active:scale-[0.98]"
                        >
                            Tâches
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            tabIndex={showActions ? 0 : -1}
                            className="w-full rounded-xl border border-white/40 bg-slate-950/70 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/30 transition hover:bg-slate-900/80 active:scale-[0.98]"
                        >
                            Fermer
                        </button>
                    </div>
                </div>

                <p className="absolute inset-x-0 bottom-0 z-20 px-6 pb-3 text-center text-[11px] text-slate-200/90">
                    © Créé par A2S.com — Tous droits réservés
                </p>
            </div>
        );
    }

    return children;
}
