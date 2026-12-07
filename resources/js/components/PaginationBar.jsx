import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

/** Numéros de pages affichés : 1 … 4 5 [6] 7 8 … 20 */
function pageWindow(current, last) {
    if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
    const pages = new Set([1, last, current, current - 1, current + 1, current - 2, current + 2]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
    const out = [];
    sorted.forEach((p, i) => {
        if (i > 0 && p - sorted[i - 1] > 1) out.push('…');
        out.push(p);
    });
    return out;
}

const btn =
    'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
const btnIdle = `${btn} border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700`;
const btnActive = `${btn} border border-brand-navy bg-brand-navy text-white`;

/**
 * Barre de pagination : « 1–50 sur 504 » + boutons de pages.
 * Masquée s'il n'y a qu'une seule page (le total reste affiché).
 */
export default function PaginationBar({ page, lastPage, total, perPage, onPage, loading = false, label = 'règlements' }) {
    const from = total === 0 ? 0 : (page - 1) * perPage + 1;
    const to = Math.min(page * perPage, total);

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
                {total === 0 ? `0 ${label}` : `${from}–${to} sur ${total} ${label}`}
            </span>
            {lastPage > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                    <button type="button" className={btnIdle} disabled={loading || page <= 1} onClick={() => onPage(1)} title="Première page">
                        <ChevronsLeft className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" className={btnIdle} disabled={loading || page <= 1} onClick={() => onPage(page - 1)} title="Page précédente">
                        <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    {pageWindow(page, lastPage).map((p, i) => (
                        p === '…' ? (
                            <span key={`gap-${i}`} className="px-1 text-slate-400">…</span>
                        ) : (
                            <button
                                key={p}
                                type="button"
                                disabled={loading}
                                onClick={() => onPage(p)}
                                className={p === page ? btnActive : btnIdle}
                                aria-current={p === page ? 'page' : undefined}
                            >
                                {p}
                            </button>
                        )
                    ))}
                    <button type="button" className={btnIdle} disabled={loading || page >= lastPage} onClick={() => onPage(page + 1)} title="Page suivante">
                        <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" className={btnIdle} disabled={loading || page >= lastPage} onClick={() => onPage(lastPage)} title="Dernière page">
                        <ChevronsRight className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}
        </div>
    );
}
