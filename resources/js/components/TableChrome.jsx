const TONES = {
    orange: 'from-amber-500 via-orange-500 to-orange-700',
    navy: 'from-brand-navy via-blue-800 to-slate-800',
    blue: 'from-blue-600 via-blue-700 to-slate-800',
    slate: 'from-slate-700 via-slate-800 to-brand-navy',
    emerald: 'from-emerald-600 via-teal-600 to-teal-700',
    violet: 'from-violet-600 via-purple-600 to-indigo-700',
    rose: 'from-rose-600 via-pink-600 to-fuchsia-700',
};

export const tableFilterClass =
    'shrink-0 h-8 rounded-lg border border-white/20 bg-white/15 text-white px-2.5 text-[11px] outline-none focus:ring-2 focus:ring-white/30 placeholder:text-white/60';

/** Boutons dans la bande gradient (contraste sur fond coloré). */
export const toolbarBtnPrimary =
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white text-orange-700 font-bold text-[11px] uppercase tracking-wide px-3 py-1.5 shadow-md shadow-black/15 hover:bg-orange-50 transition-colors';
export const toolbarBtnSecondary =
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-navy text-white font-bold text-[11px] uppercase tracking-wide px-3 py-1.5 shadow-md shadow-black/20 hover:bg-blue-900 transition-colors';
export const toolbarBtnGhost =
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/30 bg-white/10 text-white font-bold text-[11px] uppercase tracking-wide px-3 py-1.5 hover:bg-white/20 transition-colors';

const KPI_TONES = {
    emerald: 'text-emerald-100',
    amber: 'text-amber-100',
    rose: 'text-rose-100',
    sky: 'text-sky-100',
    violet: 'text-violet-100',
    yellow: 'text-yellow-100',
    white: 'text-white',
};

const KPI_ACCENTS = {
    red: 'border-red-300/50 bg-red-500/40',
    violet: 'border-violet-300/50 bg-violet-500/40',
    yellow: 'border-yellow-300/50 bg-yellow-500/35',
};

/**
 * Petite carte KPI pour la bande gradient.
 * accent optionnel: red | violet | yellow — fond teinté pour Imp / Déva / Repo.
 */
export function TableKpiChip({ label, value, icon: Icon, tone = 'white', accent = null, className = '' }) {
    const shell = accent && KPI_ACCENTS[accent]
        ? KPI_ACCENTS[accent]
        : 'border-white/15 bg-black/15';

    return (
        <div
            className={`min-w-0 w-full rounded-lg border px-2 py-1.5 shadow-sm backdrop-blur-[2px] ${shell} ${className}`}
            title={`${label}: ${value}`}
        >
            <div className="flex items-center gap-1.5 min-w-0">
                {Icon ? (
                    <span className={`shrink-0 ${KPI_TONES[tone] || KPI_TONES.white} opacity-90`}>
                        <Icon className="w-3 h-3" strokeWidth={2.4} />
                    </span>
                ) : null}
                <p className="min-w-0 truncate text-[9px] font-semibold uppercase tracking-wider text-white/70 leading-none">
                    {label}
                </p>
            </div>
            <p className={`mt-1 text-[12px] font-extrabold tabular-nums leading-none truncate ${KPI_TONES[tone] || KPI_TONES.white}`}>
                {value}
            </p>
        </div>
    );
}

/**
 * Carte tableau unifiée :
 * - bande 1 = titre + actions
 * - bande 2 = filtres (scroll horizontal, pas de wrap chaotique)
 * - bande 3 = KPI en grille auto-fill (stable en fenêtres étroites)
 * - corps = children (table / cards mobile)
 */
export default function TableChrome({
    title,
    count,
    tone = 'orange',
    visibility,
    actions = null,
    filters = null,
    kpis = null,
    children,
    footer = null,
    className = '',
    bodyClassName = '',
}) {
    const v = visibility || {};
    const showActions = Boolean(v.showActions && actions);
    const showFilters = Boolean(v.showFilters && filters);
    const showKpi = Boolean(v.showKpi && kpis);
    const gradient = TONES[tone] || TONES.orange;

    return (
        <div className={`glass-card min-w-0 max-w-full overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60 flex flex-col flex-1 min-h-0 ${className}`}>
            <div className={`shrink-0 bg-gradient-to-br ${gradient} border-b border-white/10`}>
                {/* Titre + actions */}
                <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
                    {title ? (
                        <h3 className="min-w-0 flex-1 truncate text-[12px] font-bold text-white uppercase tracking-wide">
                            {title}
                            {count != null && (
                                <span className="ml-1.5 font-semibold text-white/75">({count})</span>
                            )}
                        </h3>
                    ) : <div className="flex-1" />}
                    {showActions ? (
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                            {actions}
                        </div>
                    ) : null}
                </div>

                {/* Filtres : une seule ligne scrollable */}
                {showFilters ? (
                    <div className="border-t border-white/10 px-3 py-2 sm:px-4">
                        <div
                            className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5
                                [scrollbar-width:thin]
                                [&::-webkit-scrollbar]:h-1.5
                                [&::-webkit-scrollbar-thumb]:rounded-full
                                [&::-webkit-scrollbar-thumb]:bg-white/25
                                [&>*]:shrink-0
                                [&_form]:flex [&_form]:min-w-0 [&_form]:flex-nowrap [&_form]:items-center [&_form]:gap-1.5"
                        >
                            {filters}
                        </div>
                    </div>
                ) : null}

                {/* KPI : grille qui se réorganise proprement */}
                {showKpi ? (
                    <div className="border-t border-white/10 bg-black/10 px-3 py-2 sm:px-4">
                        <div
                            className="grid gap-1.5"
                            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(6.5rem, 1fr))' }}
                        >
                            {kpis}
                        </div>
                    </div>
                ) : null}
            </div>

            <div className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white/40 dark:bg-transparent ${bodyClassName}`}>
                {children}
            </div>
            {footer ? <div className="shrink-0 border-t border-slate-200/70 dark:border-slate-700/60">{footer}</div> : null}
        </div>
    );
}
