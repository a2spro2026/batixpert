import { useEffect, useRef, useState } from 'react';

const SESSION_KEY = 'bx_splash_done';
const MIN_MS = 2800;
const MAX_MS = 5200;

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

/**
 * Splash d'ouverture ERP (/app) : vidéo + slogan + copyright.
 * Une fois par onglet / session (sessionStorage).
 */
export default function AppSplash({ children }) {
    const [visible, setVisible] = useState(() => !alreadySeen());
    const [fading, setFading] = useState(false);
    const closed = useRef(false);
    const started = useRef(Date.now());

    const close = () => {
        if (closed.current) return;
        closed.current = true;
        markSeen();
        setFading(true);
        window.setTimeout(() => setVisible(false), 420);
    };

    useEffect(() => {
        if (!visible) return undefined;
        started.current = Date.now();
        const maxTimer = window.setTimeout(close, MAX_MS);
        return () => window.clearTimeout(maxTimer);
    }, [visible]);

    const onVideoEnded = () => {
        const elapsed = Date.now() - started.current;
        const wait = Math.max(0, MIN_MS - elapsed);
        window.setTimeout(close, wait);
    };

    if (!visible) return children;

    return (
        <>
            {children}
            <div
                className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0f1b3a] transition-opacity duration-400 ${
                    fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                role="dialog"
                aria-label="Ouverture BatiXpert"
            >
                <div className="relative w-full max-w-[420px] px-6 flex flex-col items-center">
                    <video
                        className="w-full max-h-[72vh] object-contain rounded-[1.5rem]"
                        src="/icons/batixpert-app-open.mp4"
                        poster="/icons/splash-still.jpg"
                        autoPlay
                        muted
                        playsInline
                        onEnded={onVideoEnded}
                        onError={close}
                    />
                    <button
                        type="button"
                        onClick={close}
                        className="mt-5 text-sm font-semibold text-orange-400/90 hover:text-orange-300 underline-offset-4 hover:underline"
                    >
                        Continuer
                    </button>
                </div>
                <p className="absolute bottom-5 left-0 right-0 text-center text-[11px] text-slate-400 px-4">
                    © Créé par A2S.com — Tous droits réservés
                </p>
            </div>
        </>
    );
}
