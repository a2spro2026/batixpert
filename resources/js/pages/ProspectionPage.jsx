import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Eye, X, Search, RefreshCw, Hourglass, Ban, BadgeCheck } from 'lucide-react';
import api from '../lib/api';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import { PageVisibilityToggles, usePageVisibility } from '../components/PageVisibility';
import TableChrome, { TableKpiChip, tableFilterClass } from '../components/TableChrome';
import PaginationBar from '../components/PaginationBar';

const PER_PAGE = 50;

const TYPE_OPTIONS = [
    { value: 'rev', label: 'Revendeur', short: 'Rev' },
    { value: 'entr', label: 'Entrepreneur', short: 'Entr' },
    { value: 'promo', label: 'Promoteur', short: 'Promo' },
    { value: 'clt_div', label: 'Client divers', short: 'Clt div' },
];

const STATUT_OPTIONS = [
    { value: 'en_attente', label: 'En attente' },
    { value: 'refuse', label: 'Refusé' },
    { value: 'valide', label: 'Validé' },
];

const TYPE_BADGE = {
    rev: 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
    entr: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    promo: 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
    clt_div: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
};

function TypeBadge({ row }) {
    return (
        <span
            title={row.type_label}
            className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold uppercase ${TYPE_BADGE[row.type] || 'bg-slate-100 text-slate-600'}`}
        >
            {row.type_short}
        </span>
    );
}

function StatutBadge({ status }) {
    if (status === 'valide') {
        return <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Validé</span>;
    }
    if (status === 'refuse') {
        return <span className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300">Refusé</span>;
    }
    return <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">En attente</span>;
}

function ActionBtn({ title, icon: Icon, color = 'slate', onClick, disabled = false }) {
    const colors = {
        green: 'hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-400',
        red: 'hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400',
        blue: 'hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400',
        slate: 'hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200',
    };
    return (
        <button
            type="button"
            title={title}
            disabled={disabled}
            onClick={onClick}
            className={`p-1.5 rounded-lg text-slate-400 transition-colors disabled:opacity-40 ${colors[color]}`}
        >
            <Icon className="w-4 h-4" strokeWidth={2.2} />
        </button>
    );
}

function DetailModal({ row, onClose }) {
    if (!row) return null;
    const lines = [
        ['ID', row.code],
        ['Date', row.date],
        ['Nom complet', row.name],
        ['Statut', row.role_label || '—'],
        ['Profil', row.type_label],
        ['Ville', row.city || '—'],
        ['Téléphone', row.phone || '—'],
        ['E-mail', row.email || '—'],
        ['Message', row.message || '—'],
    ];
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-white">Demande {row.code}</h3>
                    <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <dl className="space-y-2 text-sm">
                    {lines.map(([label, value]) => (
                        <div key={label} className="flex gap-3">
                            <dt className="w-28 shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                            <dd className="min-w-0 break-words text-slate-800 dark:text-slate-100">{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    );
}

export default function ProspectionPage() {
    const visibility = usePageVisibility({ actions: false, kpi: true, filters: true });
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({ total: 0, en_attente: 0, refuse: 0, valide: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [busyId, setBusyId] = useState(null);
    const [viewRow, setViewRow] = useState(null);
    const [filters, setFilters] = useState({ statut: '', type: '', search: '' });
    const [page, setPage] = useState(1);

    const load = useCallback(() => {
        setLoading(true);
        api.get('/prospects')
            .then((r) => {
                setRows(r.data.data ?? []);
                setMeta(r.data.meta ?? { total: 0, en_attente: 0, refuse: 0, valide: 0 });
            })
            .catch(() => setRows([]))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => { load(); }, [load]);

    const filtered = useMemo(() => {
        const q = filters.search.trim().toLowerCase();
        return rows.filter((r) => {
            if (filters.statut && r.status !== filters.statut) return false;
            if (filters.type && r.type !== filters.type) return false;
            if (q && ![r.name, r.city, r.phone, r.code].some((v) => String(v || '').toLowerCase().includes(q))) return false;
            return true;
        });
    }, [rows, filters]);

    useEffect(() => { setPage(1); }, [filters]);

    const lastPage = Math.max(Math.ceil(filtered.length / PER_PAGE), 1);
    const safePage = Math.min(page, lastPage);
    const paged = useMemo(
        () => filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
        [filtered, safePage],
    );

    const act = async (row, action) => {
        setError('');
        setInfo('');
        setBusyId(row.id);
        try {
            const res = await api.post(`/prospects/${row.id}/${action}`);
            setInfo(res.data?.message || '');
            window.dispatchEvent(new Event('relances-changed'));
            load();
        } catch (err) {
            setError(err.response?.data?.message || "Erreur lors de l'opération");
        } finally {
            setBusyId(null);
        }
    };

    const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

    const renderActions = (row) => {
        const busy = busyId === row.id;
        if (row.status === 'valide') {
            return (
                <div className="flex items-center justify-center gap-1">
                    <ActionBtn title="Voir" icon={Eye} color="slate" onClick={() => setViewRow(row)} />
                    <StatutBadge status="valide" />
                </div>
            );
        }
        if (row.status === 'refuse') {
            return (
                <div className="flex items-center justify-center gap-1">
                    <ActionBtn title="Voir" icon={Eye} color="slate" onClick={() => setViewRow(row)} />
                    <ActionBtn title="Réactiver" icon={RotateCcw} color="blue" disabled={busy} onClick={() => act(row, 'reactiver')} />
                </div>
            );
        }
        return (
            <div className="flex items-center justify-center gap-1">
                <ActionBtn title="Voir" icon={Eye} color="slate" onClick={() => setViewRow(row)} />
                <ActionBtn title="Valider (créer la fiche client)" icon={CheckCircle2} color="green" disabled={busy} onClick={() => act(row, 'valider')} />
                <ActionBtn title="Refuser" icon={XCircle} color="red" disabled={busy} onClick={() => act(row, 'refuser')} />
            </div>
        );
    };

    const rowClass = (row) => (row.status === 'refuse'
        ? 'opacity-50 grayscale bg-slate-50 dark:bg-slate-800/40'
        : 'hover:bg-blue-50/40 dark:hover:bg-slate-800/40');

    return (
        <div className="flex h-full min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden gap-3">
            {error && (
                <div className="shrink-0 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">{error}</div>
            )}
            {info && !error && (
                <div className="shrink-0 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300">{info}</div>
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
                title="Prospection"
                count={filtered.length}
                tone="emerald"
                visibility={visibility}
                footer={(
                    <PaginationBar
                        page={safePage}
                        lastPage={lastPage}
                        total={filtered.length}
                        perPage={PER_PAGE}
                        onPage={setPage}
                        label="demandes"
                    />
                )}
                filters={(
                    <div className="flex flex-wrap items-center gap-2">
                        <select value={filters.statut} onChange={(e) => setFilter('statut', e.target.value)} className={`${tableFilterClass} w-28`} title="Statut">
                            <option value="" className="text-slate-900">Statut</option>
                            {STATUT_OPTIONS.map((s) => <option key={s.value} value={s.value} className="text-slate-900">{s.label}</option>)}
                        </select>
                        <select value={filters.type} onChange={(e) => setFilter('type', e.target.value)} className={`${tableFilterClass} w-32`} title="Type">
                            <option value="" className="text-slate-900">Type</option>
                            {TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value} className="text-slate-900">{t.label}</option>)}
                        </select>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/70" />
                            <input
                                type="text"
                                value={filters.search}
                                onChange={(e) => setFilter('search', e.target.value)}
                                placeholder="Nom, ville, contact…"
                                className={`${tableFilterClass} w-44 pl-7`}
                            />
                        </div>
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
                        <TableKpiChip label="En attente" value={meta.en_attente} icon={Hourglass} tone="amber" />
                        <TableKpiChip label="Refusées" value={meta.refuse} icon={Ban} tone="rose" />
                        <TableKpiChip label="Validées" value={meta.valide} icon={BadgeCheck} tone="emerald" />
                    </>
                )}
            >
                <div className="lg:hidden flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    <MobileCardList loading={loading} empty="Aucune demande d'inscription">
                        {paged.map((row) => (
                            <div key={row.id} className={row.status === 'refuse' ? 'opacity-50 grayscale' : ''}>
                                <MobileRecordCard
                                    title={row.name}
                                    subtitle={`${row.code} · ${row.type_label}${row.role_label ? ` · ${row.role_label}` : ''}`}
                                    badge={<span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{row.date}</span>}
                                    onOpen={() => setViewRow(row)}
                                    fields={[
                                        { label: 'Ville', value: row.city || '—' },
                                        { label: 'Contact', value: [row.phone, row.email].filter(Boolean).join(' · ') || '—', wrap: true },
                                        { label: 'Statut', value: STATUT_OPTIONS.find((s) => s.value === row.status)?.label || '—' },
                                    ]}
                                    footer={<div className="flex justify-end">{renderActions(row)}</div>}
                                />
                            </div>
                        ))}
                    </MobileCardList>
                </div>

                <div className="hidden min-w-0 overflow-x-auto overflow-y-auto lg:block lg:flex-1 lg:min-h-0">
                    <table className="w-full min-w-[900px] text-sm">
                        <thead className="sticky top-0 z-10">
                            <tr className="border-b border-slate-200 bg-slate-100 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                                {['Date', 'ID', 'Nom complet', 'Type', 'Ville', 'Contact', 'Action'].map((h) => (
                                    <th key={h} className="whitespace-nowrap bg-slate-100 px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(4)].map((_, i) => (
                                    <tr key={i}>{[...Array(7)].map((__, j) => (
                                        <td key={j} className="px-3 py-3 text-center"><div className="mx-auto h-4 max-w-[80px] animate-pulse rounded bg-slate-200 dark:bg-slate-700" /></td>
                                    ))}</tr>
                                ))
                            ) : paged.length ? (
                                paged.map((row) => (
                                    <tr key={row.id} className={`transition-colors ${rowClass(row)}`}>
                                        <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-300">{row.date}</td>
                                        <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-blue-400">{row.code}</td>
                                        <td className="px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white">
                                            {row.name}
                                            {row.role_label && <span className="block text-[11px] font-normal text-slate-400">{row.role_label}</span>}
                                        </td>
                                        <td className="px-3 py-2.5 text-center"><TypeBadge row={row} /></td>
                                        <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-300">{row.city || '—'}</td>
                                        <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-300">
                                            <span className="block font-mono text-xs">{row.phone || '—'}</span>
                                            {row.email && <span className="block text-[11px] text-slate-400">{row.email}</span>}
                                        </td>
                                        <td className="px-3 py-2.5">{renderActions(row)}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">Aucune demande d&apos;inscription</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </TableChrome>

            <DetailModal row={viewRow} onClose={() => setViewRow(null)} />
        </div>
    );
}
