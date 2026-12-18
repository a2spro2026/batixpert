import { useRef, useState } from 'react';

const SESSION_KEY = 'bx_splash_done';

function alreadySeen() {
    try {
        return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
        return false;
    }
}

function markSeen() {
    try {
        sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
        /* ignore */
    }
}

function quitApp() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
    // Fallback navigateur / PWA si close() est bloqué
    window.setTimeout(() => {
        window.location.replace('/');
    }, 150);
}

/**
 * Splash d'ouverture ERP (/app) : vidéo + slogan + actions.
 * Une fois par onglet / session (sessionStorage).
 */
export default function AppSplash({ children }) {
    const [visible, setVisible] = useState(() => !alreadySeen());
    const [fading, setFading] = useState(false);
    const closed = useRef(false);

    const dismiss = (after) => {
        if (closed.current) return;
        closed.current = true;
        markSeen();
        setFading(true);
        window.setTimeout(() => {
            setVisible(false);
            after?.();
        }, 320);
    };

    const onConnect = () => {
        dismiss(() => {
            window.location.assign('/?login=1');
        });
    };

    const onClose = () => {
        dismiss(() => {
            quitApp();
        });
    };

    if (!visible) return children;

    return (
        <>
            {children}
            <div
                className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0f1b3a] transition-opacity duration-300 ${
                    fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                role="dialog"
                aria-label="Ouverture BatiXpert"
            >
                <div className="relative w-full max-w-[420px] px-6 flex flex-col items-center">
                    <video
                        className="w-full max-h-[58vh] object-contain rounded-[1.5rem]"
                        src="/icons/batixpert-app-open.mp4"
                        poster="/icons/splash-still.jpg"
                        autoPlay
                        muted
                        playsInline
                        loop
                    />
                    <p className="mt-5 text-center text-[15px] sm:text-base font-medium tracking-wide text-slate-200/95">
                        Pilotez en toute Sécurité
                    </p>
                    <div className="mt-6 flex w-full max-w-[320px] flex-col gap-3 sm:flex-row sm:justify-center">
                        <button
                            type="button"
                            onClick={onConnect}
                            className="flex-1 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-950/30 transition hover:bg-orange-400 active:scale-[0.98]"
                        >
                            Se connecter
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-xl border border-slate-500/60 bg-transparent px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10 active:scale-[0.98]"
                        >
                            Fermer
                        </button>
                    </div>
                </div>
                <p className="absolute bottom-5 left-0 right-0 text-center text-[11px] text-slate-400 px-4">
                    © Créé par A2S.com — Tous droits réservés
                </p>
            </div>
        </>
    );
}
