import { useEffect, useRef, useState } from 'react';
import {
    EXIT_EVENT,
    EXIT_KEY,
    SPLASH_KEY,
    WELCOME_KEY,
    readGateFlag,
    tryNativeClose,
    writeGateFlag,
} from '../lib/appGate';

/**
 * Splash d'ouverture ERP (/app).
 * Fermer / exit → window.close() synchrone (comme avant), sans about:blank ni reload.
 */
export default function AppSplash({ children }) {
    const [visible, setVisible] = useState(() => !readGateFlag(SPLASH_KEY) && !readGateFlag(EXIT_KEY));
    const [exited, setExited] = useState(() => readGateFlag(EXIT_KEY));
    const [fading, setFading] = useState(false);
    const [showActions, setShowActions] = useState(false);
    const closed = useRef(false);

    const enterExitMode = () => {
        writeGateFlag(SPLASH_KEY, true);
        writeGateFlag(EXIT_KEY, true);
        writeGateFlag(WELCOME_KEY, false);
        tryNativeClose();
        setFading(true);
        setExited(true);
        setVisible(false);
        window.setTimeout(tryNativeClose, 50);
        window.setTimeout(tryNativeClose, 200);
        // Si le système refuse la fermeture : ne pas rester bloqué sur écran bleu.
        window.setTimeout(() => {
            try {
                if (document.visibilityState === 'hidden') return;
            } catch {
                /* ignore */
            }
            writeGateFlag(EXIT_KEY, false);
            writeGateFlag(SPLASH_KEY, false);
            setExited(false);
            setVisible(true);
            setShowActions(true);
            setFading(false);
            closed.current = false;
        }, 700);
    };

    useEffect(() => {
        const onExit = () => enterExitMode();
        window.addEventListener(EXIT_EVENT, onExit);
        return () => window.removeEventListener(EXIT_EVENT, onExit);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Session déjà en mode exit (ex. déconnexion précédente) : retry close, sinon splash.
    useEffect(() => {
        if (!readGateFlag(EXIT_KEY)) return undefined;
        tryNativeClose();
        const t = window.setTimeout(() => {
            try {
                if (document.visibilityState === 'hidden') return;
            } catch {
                /* ignore */
            }
            writeGateFlag(EXIT_KEY, false);
            writeGateFlag(SPLASH_KEY, false);
            setExited(false);
            setVisible(true);
            setShowActions(true);
            setFading(false);
            closed.current = false;
        }, 700);
        return () => window.clearTimeout(t);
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
            setExited(false);
            // PWA : login in-app. Navigateur : panneau Espace pro sur la vitrine.
            let standalone = false;
            try {
                standalone =
                    window.matchMedia('(display-mode: standalone)').matches ||
                    window.navigator.standalone === true;
            } catch {
                /* ignore */
            }
            window.location.assign(standalone ? '/app/login' : '/?login=1');
        }, 320);
    };

    const onClose = (e) => {
        e.stopPropagation();
        if (closed.current) return;
        closed.current = true;
        enterExitMode();
    };

    if (exited) {
        return <div className="fixed inset-0 z-[9999] bg-[#0a1024]" aria-hidden />;
    }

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
