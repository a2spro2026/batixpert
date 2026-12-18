import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    FileText, Printer, X, RefreshCw, Search, AlertTriangle, Ban, Clock,
    ArrowDownCircle, ArrowUpCircle, BadgeCheck, Vault, Scale, Package,
} from 'lucide-react';
import api from '../lib/api';
import { downloadPdf, openPrintPreview } from '../lib/printDocument';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import { usePageVisibility, PageVisibilityToggles } from '../components/PageVisibility';
import TableChrome, { TableKpiChip, tableFilterClass, toolbarBtnPrimary, toolbarBtnSecondary, toolbarBtnGhost } from '../components/TableChrome';
import ExercicePills, { currentExercice, monthOptionsForExercice } from '../components/ExercicePills';
import PaginationBar from '../components/PaginationBar';

const PER_PAGE = 50;

const emptyFilters = {
    exercice: currentExercice(),
    mois: '',
    date_from: '',
    date_to: '',
    client_id: '',
    tresorerie: '',
};

function scopedToExercice(filters, exercice) {
    const year = String(exercice);
    const inYear = (value) => !value || String(value).startsWith(`${year}-`);
    return {
        ...filters,
        exercice: year,
        mois: inYear(filters.mois) ? filters.mois : '',
        date_from: inYear(filters.date_from) ? filters.date_from : '',
        date_to: inYear(filters.date_to) ? filters.date_to : '',
    };
}

const columns = [
    'Opération', 'Date', 'N° Bn', 'Client Livré', 'Ville Liv', 'Qte',
    'Débit', 'Crédit', 'Solde', 'Type Rég', 'N° Rég', 'Nom Tiré',
    'Date Encaiss', 'Payé', 'Dévalidé', 'Impayé', 'Reporté',
];

function formatMontant(value) {
    const n = Number(value) || 0;
    if (Math.abs(n) < 0.005) return '—';
    return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatQty(value) {
    if (value === null || value === undefined || value === '') return '—';
    const n = Number(value) || 0;
    if (Math.abs(n) < 0.0005) return '—';
    return n.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

function StatusMark({ active, tone }) {
    if (!active) return <span className="text-slate-300 dark:text-slate-600">—</span>;
    const colors = {
        green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
        violet: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
        red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
        yellow: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    };
    return (
        <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${colors[tone]}`}>
            ✓
        </span>
    );
}

/** Chronologique par date d'opération — ordre API, sans bandes de mois ni regroupement client. */
function rowsByOperationDate(rows) {
    return (rows || []).map((row) => ({ kind: 'row', row }));
}

function buildPrintHtml(rows, summary, filtersLabel) {
    const grouped = rowsByOperationDate(rows);
    const body = grouped.map((entry) => {
        if (entry.kind === 'month') {
            return `<tr class="month"><td colspan="${columns.length}">${entry.label}</td></tr>`;
        }
        const row = entry.row;
        return `<tr>
        <td>${row.operation || '—'}</td>
        <td>${row.date || '—'}</td>
        <td>${row.numero_bn || '—'}</td>
        <td>${row.client_livre || '—'}</td>
        <td>${row.ville_liv || '—'}</td>
        <td>${formatQty(row.qte)}</td>
        <td>${formatMontant(row.debit)}</td>
        <td>${formatMontant(row.credit)}</td>
        <td>${(Number(row.solde) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td>${row.type_reg || '—'}</td>
        <td>${row.numero_reg || '—'}</td>
        <td>${row.nom_tire || '—'}</td>
        <td>${row.date_encaiss || '—'}</td>
        <td>${row.paye ? 'Oui' : '—'}</td>
        <td>${row.devalide ? 'Oui' : '—'}</td>
        <td>${row.impaye ? 'Oui' : '—'}</td>
        <td>${row.reporte ? 'Oui' : '—'}</td>
    </tr>`;
    }).join('');

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Relevé Compte Client</title>
<style>
body{font-family:Arial,sans-serif;padding:24px;color:#1e293b;font-size:11px}
h1{color:#1e3a5f;font-size:20px;margin:0 0 4px}
.sub{color:#64748b;margin-bottom:12px}
.cards{display:flex;gap:10px;margin:12px 0 16px}
.card{flex:1;padding:10px;border-radius:8px;color:#fff;font-weight:700}
table{width:100%;border-collapse:collapse}
th,td{border:1px solid #e2e8f0;padding:5px 4px;text-align:center}
th{background:#f1f5f9;font-size:9px;text-transform:uppercase}
tr.month td{background:#1e3a5f;color:#fff;font-weight:800;text-align:left;letter-spacing:.04em;text-transform:uppercase;font-size:9px}
</style></head><body>
<h1>BATIXPERT — Relevé de compte client</h1>
<p class="sub">${filtersLabel}</p>
<div class="cards">
<div class="card" style="background:#dc2626">Imp : ${(Number(summary.total_imp) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</div>
<div class="card" style="background:#7c3aed">Déva : ${(Number(summary.total_deva) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</div>
<div class="card" style="background:#d97706">Repo : ${(Number(summary.total_repo) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</div>
</div>
<table>
<thead><tr>${columns.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
<tbody>${body || '<tr><td colspan="17">Aucune opération</td></tr>'}</tbody>
</table>
</body></html>`;
}

const RELEVE_PRINT_OPTIONS = { title: 'Relevé de compte client', filename: 'releve-compte-client', orientation: 'landscape', width: 1400 };

function openPrintable(rows, summary, filtersLabel) {
    openPrintPreview(buildPrintHtml(rows, summary, filtersLabel), RELEVE_PRINT_OPTIONS);
}

function exportPdf(rows, summary, filtersLabel) {
    return downloadPdf(buildPrintHtml(rows, summary, filtersLabel), { ...RELEVE_PRINT_OPTIONS, share: true });
}

export default function ClientRelevePage() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const bootstrapped = useRef(false);
    const [filters, setFilters] = useState(emptyFilters);
    const [applied, setApplied] = useState(emptyFilters);
    const [clients, setClients] = useState([]);
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState({
        total_imp: 0, total_deva: 0, total_repo: 0,
        total_debit: 0, total_credit: 0, total_encaisse: 0,
        total_coffre: 0, solde: 0, total_qte: 0,
    });
    const [tresoreries, setTresoreries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pdfBusy, setPdfBusy] = useState(false);
    const visibility = usePageVisibility();

    const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

    const load = useCallback(() => {
        setLoading(true);
        const params = {};
        if (applied.exercice) params.exercice = applied.exercice;
        if (applied.mois) params.mois = applied.mois;
        if (!applied.mois && applied.date_from) params.date_from = applied.date_from;
        if (!applied.mois && applied.date_to) params.date_to = applied.date_to;
        if (applied.client_id) params.client_id = applied.client_id;
        if (applied.tresorerie) params.tresorerie = applied.tresorerie;

        api.get('/client-releve', { params })
            .then((r) => {
                setRows(r.data.data ?? []);
                setSummary({
                    total_imp: Number(r.data.meta?.total_imp) || 0,
                    total_deva: Number(r.data.meta?.total_deva) || 0,
                    total_repo: Number(r.data.meta?.total_repo) || 0,
                    total_debit: Number(r.data.meta?.total_debit) || 0,
                    total_credit: Number(r.data.meta?.total_credit) || 0,
                    total_encaisse: Number(r.data.meta?.total_encaisse) || 0,
                    total_coffre: Number(r.data.meta?.total_coffre) || 0,
                    solde: Number(r.data.meta?.solde) || 0,
                    total_qte: Number(r.data.meta?.total_qte) || 0,
                });
            })
            .catch(() => {
                setRows([]);
                setSummary({
                    total_imp: 0, total_deva: 0, total_repo: 0,
                    total_debit: 0, total_credit: 0, total_encaisse: 0,
                    total_coffre: 0, solde: 0, total_qte: 0,
                });
            })
            .finally(() => setLoading(false));
    }, [applied]);

    useEffect(() => {
        api.get('/clients', { params: { all: 1 } })
            .then((r) => setClients(r.data.data ?? []))
            .catch(() => setClients([]));
        api.get('/client-payments/meta')
            .then((r) => setTresoreries(r.data?.tresoreries ?? []))
            .catch(() => setTresoreries([]));
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        if (bootstrapped.current) return;
        const next = {
            exercice: params.get('exercice') || currentExercice(),
            mois: params.get('mois') || '',
            date_from: params.get('date_from') || '',
            date_to: params.get('date_to') || '',
            client_id: params.get('client_id') || '',
            tresorerie: params.get('tresorerie') || '',
        };
        if (!next.exercice && !next.mois && !next.date_from && !next.date_to && !next.client_id && !next.tresorerie) return;
        bootstrapped.current = true;
        setFilters(next);
        setApplied(next);
    }, [params]);

    const handleSearch = () => setApplied({ ...filters });
    const handleReset = () => {
        setFilters(emptyFilters);
        setApplied(emptyFilters);
    };

    const clientName = clients.find((c) => String(c.id) === String(applied.client_id))?.name || 'Tous les clients';
    const monthOptions = monthOptionsForExercice(applied.exercice);
    const monthLabel = monthOptions.find((m) => m.value === applied.mois)?.label || null;
    const filtersLabel = [
        monthLabel && monthLabel !== 'Tous les mois' ? monthLabel : null,
        !applied.mois && applied.date_from ? `Du ${applied.date_from}` : null,
        !applied.mois && applied.date_to ? `au ${applied.date_to}` : null,
        clientName !== 'Tous les clients' ? clientName : null,
        applied.tresorerie ? `Trésorerie : ${applied.tresorerie}` : null,
    ].filter(Boolean).join(' · ');
    const groupedRows = rowsByOperationDate(rows);
    const dataRows = groupedRows.filter((e) => e.kind === 'row');

    // Pagination (50 opérations par page) — soldes et totaux restent ceux du relevé complet
    const [page, setPage] = useState(1);
    const lastPage = Math.max(Math.ceil(groupedRows.length / PER_PAGE), 1);
    const safePage = Math.min(page, lastPage);
    const pagedGroupedRows = useMemo(
        () => groupedRows.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
        [groupedRows, safePage],
    );
    useEffect(() => { setPage(1); }, [applied]);

    return (
        <div className="flex flex-col flex-1 min-h-0 min-w-0 h-full overflow-hidden gap-2.5 sm:gap-3">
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
                title="Relevé de compte"
                count={dataRows.length}
                footer={(
                    <PaginationBar
                        page={safePage}
                        lastPage={lastPage}
                        total={groupedRows.length}
                        perPage={PER_PAGE}
                        onPage={setPage}
                        label="opérations"
                    />
                )}
                tone="navy"
                visibility={visibility}
                className="flex min-h-0 min-w-0 flex-1 flex-col"
                actions={(
                    <>
                        {visibility.canImprimer && (
                            <>
                                <button
                                    type="button"
                                    disabled={pdfBusy || loading}
                                    onClick={() => {
                                        setPdfBusy(true);
                                        exportPdf(rows, summary, filtersLabel)
                                            .catch(() => window.alert('Impossible de générer le PDF.'))
                                            .finally(() => setPdfBusy(false));
                                    }}
                                    className={toolbarBtnPrimary}
                                >
                                    <FileText className="w-3.5 h-3.5" /> {pdfBusy ? 'PDF…' : 'Envoyer PDF'}
                                </button>
                                <button type="button" onClick={() => openPrintable(rows, summary, filtersLabel)} className={toolbarBtnSecondary}>
                                    <Printer className="w-3.5 h-3.5" /> Imprimer
                                </button>
                            </>
                        )}
                        <button type="button" onClick={() => navigate('/')} className={toolbarBtnGhost}>
                            <X className="w-3.5 h-3.5" /> Fermer
                        </button>
                    </>
                )}
                filters={(
                    <>
                        <ExercicePills
                            value={applied.exercice}
                            onChange={(exercice) => {
                                const next = scopedToExercice(filters, exercice);
                                setFilters(next);
                                setApplied(next);
                            }}
                        />
                        <select
                            value={filters.mois}
                            onChange={(e) => {
                                const mois = e.target.value;
                                setFilters((f) => ({
                                    ...f,
                                    mois,
                                    ...(mois ? { date_from: '', date_to: '' } : {}),
                                }));
                            }}
                            className={`${tableFilterClass} w-28`}
                            title="Mois"
                        >
                            {monthOptionsForExercice(filters.exercice || applied.exercice).map((m) => (
                                <option key={m.value || 'all'} value={m.value} className="text-slate-900">{m.label}</option>
                            ))}
                        </select>
                        <input
                            type="date"
                            min={`${filters.exercice || applied.exercice}-01-01`}
                            max={`${filters.exercice || applied.exercice}-12-31`}
                            value={filters.date_from}
                            onChange={(e) => setFilters((f) => ({
                                ...f,
                                date_from: e.target.value,
                                ...(e.target.value ? { mois: '' } : {}),
                            }))}
                            className={`${tableFilterClass} w-28`}
                            title="De"
                        />
                        <input
                            type="date"
                            min={`${filters.exercice || applied.exercice}-01-01`}
                            max={`${filters.exercice || applied.exercice}-12-31`}
                            value={filters.date_to}
                            onChange={(e) => setFilters((f) => ({
                                ...f,
                                date_to: e.target.value,
                                ...(e.target.value ? { mois: '' } : {}),
                            }))}
                            className={`${tableFilterClass} w-28`}
                            title="A"
                        />
                        <select value={filters.client_id} onChange={(e) => setFilter('client_id', e.target.value)} className={`${tableFilterClass} w-36`} title="Client">
                            <option value="" className="text-slate-900">Tous les clients</option>
                            {clients.map((c) => (
                                <option key={c.id} value={c.id} className="text-slate-900">{c.name}</option>
                            ))}
                        </select>
                        <select value={filters.tresorerie} onChange={(e) => setFilter('tresorerie', e.target.value)} className={`${tableFilterClass} w-32`} title="Trésorerie">
                            <option value="" className="text-slate-900">Toutes</option>
                            {tresoreries.map((t) => (
                                <option key={t} value={t} className="text-slate-900">{t}</option>
                            ))}
                        </select>
                        <button type="button" onClick={handleSearch} className={toolbarBtnGhost} title="Rechercher">
                            <Search className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={load} disabled={loading} className={toolbarBtnGhost} title="Actualiser">
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <button type="button" onClick={handleReset} className={toolbarBtnGhost} title="Réinitialiser">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </>
                )}
                kpis={(
                    <>
                        <TableKpiChip label="Débit" value={formatMontant(summary.total_debit)} icon={ArrowDownCircle} tone="rose" />
                        <TableKpiChip label="Crédit" value={formatMontant(summary.total_credit)} icon={ArrowUpCircle} tone="emerald" />
                        <TableKpiChip label="Encaissé" value={formatMontant(summary.total_encaisse)} icon={BadgeCheck} tone="sky" />
                        <TableKpiChip label="Coffre" value={formatMontant(summary.total_coffre)} icon={Vault} tone="sky" />
                        <TableKpiChip label="Solde" value={formatMontant(summary.solde)} icon={Scale} tone="amber" />
                        <TableKpiChip label="Qté" value={formatQty(summary.total_qte)} icon={Package} tone="white" />
                        <TableKpiChip label="Imp" value={formatMontant(summary.total_imp)} icon={AlertTriangle} tone="rose" accent="red" />
                        <TableKpiChip label="Déva" value={formatMontant(summary.total_deva)} icon={Ban} tone="violet" accent="violet" />
                        <TableKpiChip label="Repo" value={formatMontant(summary.total_repo)} icon={Clock} tone="yellow" accent="yellow" />
                    </>
                )}
            >
                <div className="lg:hidden flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain">
                    <MobileCardList loading={loading} empty="Aucune opération pour ces critères">
                        {pagedGroupedRows.map((entry, idx) => {
                            if (entry.kind === 'month') {
                                return (
                                    <div
                                        key={`month-${entry.key}-${idx}`}
                                        className="px-3 py-2 rounded-xl bg-gradient-to-r from-brand-navy via-blue-800 to-blue-900 text-white text-[11px] font-bold uppercase tracking-wide shadow-sm"
                                    >
                                        {entry.label}
                                    </div>
                                );
                            }
                            const row = entry.row;
                            const statusChips = [
                                row.paye ? { label: 'Payé', tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' } : null,
                                row.devalide ? { label: 'Dévalidé', tone: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' } : null,
                                row.impaye ? { label: 'Impayé', tone: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' } : null,
                                row.reporte ? { label: 'Reporté', tone: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' } : null,
                            ].filter(Boolean);
                            const meta = [row.ville_liv, row.type_reg, row.numero_reg].filter(Boolean).join(' · ');
                            return (
                                <MobileRecordCard
                                    key={`${row.operation}-${row.numero_bn}-${idx}`}
                                    title={row.numero_bn || row.operation || '—'}
                                    subtitle={row.client_livre || '—'}
                                    badge={(
                                        <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                            row.operation === 'Vente'
                                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                        }`}>
                                            {row.operation || '—'}
                                        </span>
                                    )}
                                    metrics={[
                                        { label: 'Débit', value: formatMontant(row.debit), className: 'text-rose-700 dark:text-rose-400' },
                                        { label: 'Crédit', value: formatMontant(row.credit), className: 'text-emerald-700 dark:text-emerald-400' },
                                        {
                                            label: 'Solde',
                                            value: (Number(row.solde) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                                            className: 'text-brand-navy dark:text-orange-400',
                                        },
                                    ]}
                                    fields={[
                                        { label: 'Date', value: row.date || '—' },
                                        { label: 'Qté', value: formatQty(row.qte) },
                                        { label: 'Encaiss.', value: row.date_encaiss || '—' },
                                        ...(meta ? [{ label: 'Livraison · Rég.', value: meta, full: true, wrap: true }] : []),
                                        ...(row.nom_tire ? [{ label: 'Nom tiré', value: row.nom_tire, full: true, wrap: true }] : []),
                                    ]}
                                    footer={statusChips.length ? (
                                        <div className="flex flex-wrap gap-1">
                                            {statusChips.map((chip) => (
                                                <span key={chip.label} className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${chip.tone}`}>
                                                    {chip.label}
                                                </span>
                                            ))}
                                        </div>
                                    ) : null}
                                />
                            );
                        })}
                    </MobileCardList>
                </div>

                <div className="hidden min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto overscroll-contain lg:block">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 z-20">
                            <tr className="bg-gradient-to-r from-slate-100 via-slate-200/90 to-slate-100 dark:from-slate-800 dark:via-slate-700/80 dark:to-slate-800 border-b-2 border-slate-300 dark:border-slate-600 shadow-sm">
                                {columns.map((h) => (
                                    <th key={h} className="px-2.5 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-300 whitespace-nowrap text-center bg-slate-100 dark:bg-slate-800">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(6)].map((_, i) => (
                                    <tr key={i}>
                                        {columns.map((__, j) => (
                                            <td key={j} className="px-2.5 py-3 text-center">
                                                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[60px]" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : dataRows.length ? (
                                pagedGroupedRows.map((entry, idx) => {
                                    if (entry.kind === 'month') {
                                        return (
                                            <tr key={`month-${entry.key}-${idx}`} className="bg-brand-navy">
                                                <td colSpan={columns.length} className="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-white">
                                                    {entry.label}
                                                </td>
                                            </tr>
                                        );
                                    }
                                    const row = entry.row;
                                    return (
                                        <tr key={`${row.operation}-${row.numero_bn}-${idx}`} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40">
                                            <td className="px-2.5 py-2 text-center">
                                                <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                    row.operation === 'Vente'
                                                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                                }`}>
                                                    {row.operation}
                                                </span>
                                            </td>
                                            <td className="px-2.5 py-2 text-center text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.date || '—'}</td>
                                            <td className="px-2.5 py-2 text-center font-mono text-[11px] font-semibold text-brand-navy dark:text-blue-300">{row.numero_bn || '—'}</td>
                                            <td className="px-2.5 py-2 text-center text-slate-700 dark:text-slate-200 max-w-[140px] truncate" title={row.client_livre || ''}>{row.client_livre || '—'}</td>
                                            <td className="px-2.5 py-2 text-center text-slate-600 dark:text-slate-300">{row.ville_liv || '—'}</td>
                                            <td className="px-2.5 py-2 text-center tabular-nums text-slate-700 dark:text-slate-200">{formatQty(row.qte)}</td>
                                            <td className="px-2.5 py-2 text-center tabular-nums font-semibold text-rose-700 dark:text-rose-400">{formatMontant(row.debit)}</td>
                                            <td className="px-2.5 py-2 text-center tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{formatMontant(row.credit)}</td>
                                            <td className="px-2.5 py-2 text-center tabular-nums font-bold text-brand-navy dark:text-orange-400">
                                                {(Number(row.solde) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </td>
                                            <td className="px-2.5 py-2 text-center text-slate-600 dark:text-slate-300">{row.type_reg || '—'}</td>
                                            <td className="px-2.5 py-2 text-center font-mono text-[11px] text-slate-600 dark:text-slate-300">{row.numero_reg || '—'}</td>
                                            <td className="px-2.5 py-2 text-center text-slate-700 dark:text-slate-200 max-w-[120px] truncate" title={row.nom_tire || ''}>{row.nom_tire || '—'}</td>
                                            <td className="px-2.5 py-2 text-center text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.date_encaiss || '—'}</td>
                                            <td className="px-2.5 py-2 text-center"><StatusMark active={row.paye} tone="green" /></td>
                                            <td className="px-2.5 py-2 text-center"><StatusMark active={row.devalide} tone="violet" /></td>
                                            <td className="px-2.5 py-2 text-center"><StatusMark active={row.impaye} tone="red" /></td>
                                            <td className="px-2.5 py-2 text-center"><StatusMark active={row.reporte} tone="yellow" /></td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-400">
                                        Aucune opération pour ces critères
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </TableChrome>
        </div>
    );
}
