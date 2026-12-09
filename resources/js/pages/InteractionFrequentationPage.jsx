import { useCallback, useEffect, useState } from 'react';
import { Eye, MousePointerClick, RefreshCw, UserPlus, Users, Lock } from 'lucide-react';
import api from '../lib/api';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import { PageVisibilityToggles, usePageVisibility } from '../components/PageVisibility';
import TableChrome, { TableKpiChip, tableFilterClass } from '../components/TableChrome';

function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultRange() {
    const to = todayIso();
    const now = new Date();
    return {
        from: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`,
        to,
    };
}

export default function InteractionFrequentationPage() {
    const visibility = usePageVisibility({ actions: false, kpi: true, filters: true });
    const [rows, setRows] = useState([]);
    const [totals, setTotals] = useState({ visits: 0, pageviews: 0, contact_clicks: 0, espace_pro_clicks: 0, prospects: 0 });
    const [filters, setFilters] = useState(defaultRange);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(() => {
        setLoading(true);
        setError('');
        api.get('/site-stats', { params: { from: filters.from, to: filters.to } })
            .then((r) => {
                setRows(r.data.data ?? []);
                setTotals(r.data.meta?.totals ?? { visits: 0, pageviews: 0, contact_clicks: 0, espace_pro_clicks: 0, prospects: 0 });
            })
            .catch(() => {
                setRows([]);
                setError('Impossible de charger la fréquentation.');
            })
            .finally(() => setLoading(false));
    }, [filters.from, filters.to]);

    useEffect(() => { load(); }, [load]);

    const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

    return (
        <div className="flex h-full min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden gap-3">
            {error && (
                <div className="shrink-0 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">{error}</div>
            )}

            <div className="flex items-center justify-end shrink-0">
                <PageVisibilityToggles
                    hasActions={visibility.hasActions}
                    hasKpi={visibility.hasKpi}
                    hasFilters={visibility.hasFilters}
                    showActions={visibility.showActions}
                    showKpi={visibility.showKpi}
                    showFilters={visibility.showFilters}
                    onToggleActions={visibility.toggleActions}
                    onToggleKpi={visibility.toggleKpi}
                    onToggleFilters={visibility.toggleFilters}
                />
            </div>

            <TableChrome
                title="Fréquentation du site"
                count={rows.length}
                tone="violet"
                visibility={visibility}
                filters={(
                    <div className="flex flex-wrap items-center gap-2">
                        <input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} className={`${tableFilterClass} w-36`} title="Du" />
                        <input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} className={`${tableFilterClass} w-36`} title="Au" />
                        <button
                            type="button"
                            title="Actualiser"
                            disabled={loading}
                            onClick={load}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/20 disabled:opacity-60"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={2.4} />
                        </button>
                    </div>
                )}
                kpis={(
                    <>
                        <TableKpiChip label="Visites" value={totals.visits} icon={Users} tone="sky" />
                        <TableKpiChip label="Pages vues" value={totals.pageviews} icon={Eye} tone="white" />
                        <TableKpiChip label="Contactez-nous" value={totals.contact_clicks} icon={MousePointerClick} tone="amber" />
                        <TableKpiChip label="Espace pro" value={totals.espace_pro_clicks} icon={Lock} tone="violet" />
                        <TableKpiChip label="Demandes" value={totals.prospects} icon={UserPlus} tone="emerald" />
                    </>
                )}
            >
                <div className="lg:hidden flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    <MobileCardList loading={loading} empty="Aucune fréquentation sur cette période">
                        {rows.map((row) => (
                            <MobileRecordCard
                                key={row.date_raw}
                                title={row.date}
                                subtitle={`${row.visits} visite(s)`}
                                fields={[
                                    { label: 'Pages vues', value: row.pageviews },
                                    { label: 'Contact', value: row.contact_clicks },
                                    { label: 'Espace pro', value: row.espace_pro_clicks },
                                    { label: 'Demandes', value: row.prospects },
                                ]}
                            />
                        ))}
                    </MobileCardList>
                </div>

                <div className="hidden min-w-0 overflow-x-auto overflow-y-auto lg:block lg:flex-1 lg:min-h-0">
                    <table className="w-full min-w-[720px] text-sm">
                        <thead className="sticky top-0 z-10">
                            <tr className="border-b border-slate-200 bg-slate-100 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                                {['Date', 'Visites', 'Pages vues', 'Contactez-nous', 'Espace pro', 'Demandes'].map((h) => (
                                    <th key={h} className="whitespace-nowrap bg-slate-100 px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(4)].map((_, i) => (
                                    <tr key={i}>{[...Array(6)].map((__, j) => (
                                        <td key={j} className="px-3 py-3 text-center"><div className="mx-auto h-4 max-w-[60px] animate-pulse rounded bg-slate-200 dark:bg-slate-700" /></td>
                                    ))}</tr>
                                ))
                            ) : rows.length ? (
                                rows.map((row) => (
                                    <tr key={row.date_raw} className="hover:bg-violet-50/40 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white">{row.date}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-sky-700 dark:text-sky-300">{row.visits}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums text-slate-700 dark:text-slate-200">{row.pageviews}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums text-amber-700 dark:text-amber-300">{row.contact_clicks}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums text-violet-700 dark:text-violet-300">{row.espace_pro_clicks}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-emerald-700 dark:text-emerald-300">{row.prospects}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400">Aucune fréquentation sur cette période</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </TableChrome>
        </div>
    );
}
