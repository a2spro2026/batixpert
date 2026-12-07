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
    'shrink-0 rounded-lg border border-white/20 bg-white/15 text-white px-2 py-1 text-[11px] outline-none focus:ring-2 focus:ring-white/30 placeholder:text-white/60';

/** Boutons dans la bande gradient (contraste sur fond coloré). */
export const toolbarBtnPrimary =
    'inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-orange-700 font-bold text-xs uppercase tracking-wide px-3.5 py-2 shadow-md shadow-black/15 hover:bg-orange-50 transition-colors';
export const toolbarBtnSecondary =
    'inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-navy text-white font-bold text-xs uppercase tracking-wide px-3.5 py-2 shadow-md shadow-black/20 hover:bg-blue-900 transition-colors';
export const toolbarBtnGhost =
    'inline-flex items-center justify-center gap-1.5 rounded-full border border-white/30 bg-white/10 text-white font-bold text-xs uppercase tracking-wide px-3.5 py-2 hover:bg-white/20 transition-colors';

const KPI_TONES = {
    emerald: 'text-emerald-200',
    amber: 'text-amber-200',
    rose: 'text-rose-100',
    sky: 'text-sky-200',
    violet: 'text-violet-100',
    yellow: 'text-yellow-100',
    white: 'text-white',
};

const KPI_ACCENTS = {
    red: 'border-red-400/55 bg-red-600/35 shadow-red-900/20',
    violet: 'border-violet-400/55 bg-violet-600/35 shadow-violet-900/20',
    yellow: 'border-yellow-400/55 bg-yellow-500/35 shadow-yellow-900/20',
};

/**
 * Petite carte KPI pour la bande orange/navy (fond translucide).
 * accent optionnel: red | violet | yellow — fond teinté pour Imp / Déva / Repo.
 */
export function TableKpiChip({ label, value, icon: Icon, tone = 'white', accent = null, className = '' }) {
    const shell = accent && KPI_ACCENTS[accent]
        ? KPI_ACCENTS[accent]
        : 'border-white/20 bg-white/10';

    return (
        <div className={`min-w-0 inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 shadow-sm backdrop-blur-sm ${shell} ${className}`}>
            {Icon ? (
                <div className={`hidden sm:flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                    accent ? 'bg-white/20 text-white' : 'bg-white/15 text-white'
                }`}>
                    <Icon className="w-3.5 h-3.5" />
                </div>
            ) : null}
            <div className="text-right min-w-0">
                <p className="text-[8px] sm:text-[10px] font-semibold uppercase tracking-wider text-white/75 leading-none">{label}</p>
                <p className={`text-xs sm:text-sm font-bold tabular-nums leading-tight truncate ${KPI_TONES[tone] || KPI_TONES.white}`}>
                    {value}
                </p>
            </div>
        </div>
    );
}

/**
 * Carte tableau unifiée :
 * - bande gradient = titre + (actions + filtres + KPI) selon les yeux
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
    const showToolbar = showActions || showFilters || showKpi;
    const gradient = TONES[tone] || TONES.orange;

    return (
        <div className={`glass-card min-w-0 max-w-full overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60 flex flex-col flex-1 min-h-0 ${className}`}>
            <div className={`px-3 sm:px-5 py-3 sm:py-3.5 bg-gradient-to-r ${gradient} border-b border-white/10 space-y-2.5 shrink-0`}>
                {title ? (
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                        {title}
                        {count != null && (
                            <span className="ml-1.5 font-semibold text-white/80">({count})</span>
                        )}
                    </h3>
                ) : null}

                {showToolbar && (
                    <div className="flex flex-wrap items-center gap-2">
                        {showActions && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {actions}
                            </div>
                        )}
                        {showFilters && (
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1 overflow-x-auto">
                                {filters}
                            </div>
                        )}
                        {showKpi && (
                            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-auto justify-end">
                                {kpis}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white/40 dark:bg-transparent ${bodyClassName}`}>
                {children}
            </div>
            {footer ? <div className="shrink-0 border-t border-slate-200/70 dark:border-slate-700/60">{footer}</div> : null}
        </div>
    );
}
