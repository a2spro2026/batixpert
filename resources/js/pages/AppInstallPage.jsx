import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Smartphone } from 'lucide-react';

// Toujours l'adresse publique : ce lien est destiné à être envoyé.
const INSTALL_URL = 'https://batixpert.a2spr.com/app';

export default function AppInstallPage() {
    const inputRef = useRef(null);
    const [status, setStatus] = useState('');

    useEffect(() => {
        if (status !== 'copied') return undefined;
        const timer = setTimeout(() => setStatus(''), 2000);
        return () => clearTimeout(timer);
    }, [status]);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(INSTALL_URL);
            setStatus('copied');
        } catch {
            inputRef.current?.select();
            setStatus(document.execCommand('copy') ? 'copied' : 'error');
        }
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <section className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center gap-3 border-b-2 border-orange-500 bg-[#1e3a5f] px-4 py-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 shadow-md">
                        <Smartphone className="h-5 w-5 text-white" />
                    </span>
                    <h2 className="text-sm font-bold tracking-wide text-white">Lien d&apos;installation de l&apos;app</h2>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-2">
                        <input
                            ref={inputRef}
                            type="text"
                            readOnly
                            value={INSTALL_URL}
                            aria-label="Lien d'installation"
                            onFocus={(e) => e.target.select()}
                            style={{ textTransform: 'none' }}
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#1e3a5f] outline-none focus:border-orange-500 dark:border-slate-600 dark:bg-slate-800 dark:text-sky-200"
                        />
                        <button
                            type="button"
                            onClick={copy}
                            title="Copier le lien"
                            aria-label="Copier le lien"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white shadow transition ${status === 'copied' ? 'bg-emerald-600' : 'bg-orange-500 hover:bg-orange-400'}`}
                        >
                            {status === 'copied' ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                        </button>
                    </div>
                    <p role="status" className={`text-xs font-semibold ${status ? 'mt-2' : ''} ${status === 'error' ? 'text-red-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {status === 'copied' ? 'Lien copié' : status === 'error' ? 'Copie impossible. Sélectionnez le lien et copiez-le.' : ''}
                    </p>
                </div>
            </section>
        </div>
    );
}
