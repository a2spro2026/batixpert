import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { WELCOME_KEY, readGateFlag, writeGateFlag } from '../lib/appGate';

function isMobileViewport() {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
}

function greetingWord(date = new Date()) {
    const hour = date.getHours();
    return hour >= 18 || hour < 5 ? 'Bonsoir' : 'Bonjour';
}

/**
 * Message d’accueil mobile à l’ouverture de l’app (une fois par session).
 */
export default function WelcomeGreeting() {
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [leaving, setLeaving] = useState(false);

    useEffect(() => {
        if (!user?.name) return undefined;
        if (!isMobileViewport()) return undefined;
        if (readGateFlag(WELCOME_KEY)) return undefined;

        writeGateFlag(WELCOME_KEY, true);
        const showTimer = window.setTimeout(() => setOpen(true), 280);
        const hideTimer = window.setTimeout(() => setLeaving(true), 4800);
        return () => {
            window.clearTimeout(showTimer);
            window.clearTimeout(hideTimer);
        };
    }, [user?.name]);

    useEffect(() => {
        if (!leaving) return undefined;
        const t = window.setTimeout(() => setOpen(false), 320);
        return () => window.clearTimeout(t);
    }, [leaving]);

    if (!open || !user?.name) return null;

    const hello = greetingWord();

    return (
        <div
            className={`fixed inset-x-0 top-0 z-[90] flex justify-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pointer-events-none transition-all duration-300 ${
                leaving ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'
            }`}
            role="status"
            aria-live="polite"
        >
            <button
                type="button"
                onClick={() => setLeaving(true)}
                className="pointer-events-auto w-full max-w-md rounded-2xl border border-white/15 bg-[#0f1b3a]/95 px-4 py-3.5 text-left shadow-[0_16px_40px_rgba(15,27,58,0.45)] backdrop-blur-md normal-case"
            >
                <p className="text-[15px] font-semibold leading-snug text-white">
                    {hello}{' '}
                    <span className="text-orange-400">{user.name}</span>,
                </p>
                <p className="mt-1 text-[13px] font-medium leading-snug text-slate-200">
                    bienvenue sur votre plateforme commerciale{' '}
                    <span className="font-bold italic text-white">
                        Bati<span className="text-orange-500">X</span>pert
                    </span>
                    .
                </p>
            </button>
        </div>
    );
}
