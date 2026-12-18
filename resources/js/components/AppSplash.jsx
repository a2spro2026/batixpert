import { useRef, useState } from 'react';
import { EXIT_KEY, SPLASH_KEY, readGateFlag, writeGateFlag } from '../lib/appGate';

function tryNativeClose() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
}

/**
 * Splash d'ouverture ERP (/app).
 * Tant que le splash / écran de sortie est affiché, on ne monte pas le routeur.
 */
export default function AppSplash({ children }) {
    const [visible, setVisible] = useState(() => !readGateFlag(SPLASH_KEY) && !readGateFlag(EXIT_KEY));
    const [exited, setExited] = useState(() => readGateFlag(EXIT_KEY));
    const [fading, setFading] = useState(false);
    const closed = useRef(false);

    const dismissToLogin = () => {
        if (closed.current) return;
        closed.current = true;
        writeGateFlag(EXIT_KEY, false);
        writeGateFlag(SPLASH_KEY, true);
        setFading(true);
        window.setTimeout(() => {
            setVisible(false);
            setExited(false);
            if (!window.location.pathname.startsWith('/app/login')) {
                window.location.assign('/app/login');
            }
        }, 320);
    };

    const onClose = () => {
        if (closed.current) return;
        closed.current = true;
        writeGateFlag(SPLASH_KEY, true);
        writeGateFlag(EXIT_KEY, true);
        setFading(true);
        window.setTimeout(() => {
            setExited(true);
            setVisible(false);
            if (window.location.pathname !== '/app' && window.location.pathname !== '/app/') {
                window.history.replaceState({}, '', '/app/');
            }
            tryNativeClose();
        }, 280);
    };

    if (exited) {
        return (
            <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0a1024] px-6 text-center">
                <img
                    src="/icons/icon-192.png"
                    alt=""
                    className="mb-5 h-16 w-16 rounded-2xl opacity-90"
                    draggable={false}
                />
                <p className="text-lg font-semibold text-white">À bientôt</p>
                <p className="mt-2 max-w-xs text-sm text-slate-400">
                    Vous pouvez quitter l&apos;application.
                </p>
            </div>
        );
    }

    if (visible) {
        return (
            <div
                className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-300 ${
                    fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                role="dialog"
                aria-label="Ouverture BatiXpert"
            >
                <img
                    src="/icons/splash-bg-chantier.jpg"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-center"
                    draggable={false}
                />
                <div className="absolute inset-0 bg-[#0f1b3a]/35" aria-hidden />

                <div className="relative z-10 flex w-full max-w-[420px] flex-col items-center px-6">
                    <img
                        src="/icons/icon-192.png"
                        alt="BatiXpert"
                        className="h-[7.5rem] w-[7.5rem] rounded-[1.65rem] shadow-[0_12px_40px_rgba(0,0,0,0.45),0_0_48px_rgba(249,115,22,0.28)]"
                        draggable={false}
                    />
                    <h1 className="mt-5 text-center text-3xl font-bold italic tracking-tight text-white sm:text-4xl">
                        Bati<span className="text-orange-500">X</span>pert
                    </h1>
                    <div className="mt-3 flex w-full max-w-[280px] items-center gap-3">
                        <span className="h-px flex-1 bg-orange-500/80" />
                        <p className="shrink-0 text-center text-[13px] font-medium italic tracking-wide text-slate-100 sm:text-sm">
                            Pilotez en toute Sécurité
                        </p>
                        <span className="h-px flex-1 bg-orange-500/80" />
                    </div>

                    <div className="mt-8 flex w-full max-w-[320px] flex-col gap-3 sm:flex-row sm:justify-center">
                        <button
                            type="button"
                            onClick={dismissToLogin}
                            className="flex-1 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-950/40 transition hover:bg-orange-400 active:scale-[0.98]"
                        >
                            Se connecter
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-xl border border-white/25 bg-black/25 px-5 py-3 text-sm font-semibold text-slate-100 backdrop-blur-sm transition hover:bg-white/10 active:scale-[0.98]"
                        >
                            Fermer
                        </button>
                    </div>
                </div>

                <p className="absolute bottom-5 left-0 right-0 z-10 text-center text-[11px] text-slate-300/90 px-4">
                    © Créé par A2S.com — Tous droits réservés
                </p>
            </div>
        );
    }

    return children;
}
