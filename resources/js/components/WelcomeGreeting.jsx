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
 * Message d’accueil mobile à l’ouverture (carte centrée + lueur orange).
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
        const showTimer = window.setTimeout(() => setOpen(true), 320);
        const hideTimer = window.setTimeout(() => setLeaving(true), 5200);
        return () => {
            window.clearTimeout(showTimer);
            window.clearTimeout(hideTimer);
        };
    }, [user?.name]);

    useEffect(() => {
        if (!leaving) return undefined;
        const t = window.setTimeout(() => setOpen(false), 380);
        return () => window.clearTimeout(t);
    }, [leaving]);

    if (!open || !user?.name) return null;

    const hello = greetingWord();

    return (
        <div
            className={`fixed inset-0 z-[120] flex items-center justify-center px-5 transition-opacity duration-300 ${
                leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
            role="status"
            aria-live="polite"
        >
            {/* Voile sombre pour détacher le message du dashboard */}
            <button
                type="button"
                aria-label="Fermer le message de bienvenue"
                onClick={() => setLeaving(true)}
                className="absolute inset-0 bg-[#050b1a]/72 backdrop-blur-[2px]"
            />

            <div
                className={`relative w-full max-w-[22rem] transition-all duration-300 ${
                    leaving ? 'scale-95 translate-y-2 opacity-0' : 'scale-100 translate-y-0 opacity-100'
                }`}
            >
                {/* Halo lumineux derrière la carte */}
                <div
                    className="pointer-events-none absolute -inset-6 rounded-[2rem] opacity-90"
                    style={{
                        background:
                            'radial-gradient(ellipse at center, rgba(249,115,22,0.45) 0%, rgba(249,115,22,0.12) 45%, transparent 72%)',
                        filter: 'blur(8px)',
                        animation: 'bxWelcomePulse 2.4s ease-in-out infinite',
                    }}
                    aria-hidden
                />

                <button
                    type="button"
                    onClick={() => setLeaving(true)}
                    className="relative w-full overflow-hidden rounded-2xl border border-orange-400/50 bg-gradient-to-b from-[#1a2748] via-[#121c38] to-[#0a1228] px-5 py-5 text-center shadow-[0_0_0_1px_rgba(249,115,22,0.25),0_0_32px_rgba(249,115,22,0.35),0_18px_40px_rgba(0,0,0,0.55)] normal-case"
                >
                    {/* Reflet haut */}
                    <span
                        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-orange-400/20 to-transparent"
                        aria-hidden
                    />
                    {/* Liseré lumineux */}
                    <span
                        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-orange-300/30"
                        aria-hidden
                    />

                    <img
                        src="/icons/icon-192.png"
                        alt=""
                        className="relative mx-auto h-14 w-14 rounded-xl shadow-[0_0_24px_rgba(249,115,22,0.55)]"
                        draggable={false}
                    />

                    <p className="relative mt-3.5 text-[15px] font-semibold leading-snug tracking-wide text-white">
                        {hello}{' '}
                        <span className="font-bold text-orange-400 drop-shadow-[0_0_10px_rgba(249,115,22,0.85)]">
                            {user.name}
                        </span>
                        ,
                    </p>
                    <p className="relative mt-2 text-[13px] font-medium leading-relaxed text-slate-100/95">
                        bienvenue sur votre plateforme commerciale
                    </p>
                    <p className="relative mt-1.5 text-[1.15rem] font-bold italic tracking-tight text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.35)]">
                        Bati<span className="text-orange-500 drop-shadow-[0_0_14px_rgba(249,115,22,0.95)]">X</span>pert
                    </p>
                </button>
            </div>

            <style>{`
                @keyframes bxWelcomePulse {
                    0%, 100% { opacity: 0.7; transform: scale(0.96); }
                    50% { opacity: 1; transform: scale(1.04); }
                }
            `}</style>
        </div>
    );
}
