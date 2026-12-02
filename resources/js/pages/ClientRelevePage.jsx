import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    FileText, Printer, X, RefreshCw, Search, AlertTriangle, Ban, Clock,
    ArrowDownCircle, ArrowUpCircle, BadgeCheck, Vault, Scale, Package,
} from 'lucide-react';
import api from '../lib/api';
import { downloadPdf, openPrintPreview } from '../lib/printDocument';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import { usePageVisibility, PageVisibilityHeader } from '../components/PageVisibility';
import ExercicePills, { currentExercice, monthOptionsForExercice } from '../components/ExercicePills';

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

function Field({ label, children }) {
    return (
        <div className="min-w-0">
            <label className="field-label field-label-compact">{label}</label>
            {children}
        </div>
    );
}

const filterClass =
    'w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy';

const dateFilterClass =
    'w-full rounded-md border border-slate-200/70 dark:border-slate-600/70 bg-slate-50/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 px-2 py-1.5 text-[11px] outline-none focus:ring-1 focus:ring-brand-navy/20 focus:border-slate-300';

function SummaryCard({ label, value, gradient, glow, icon: Icon, compact = false, format = 'money' }) {
    const display = format === 'qty'
        ? (Number(value) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 })
        : (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return (
        <div
            className={`group relative overflow-hidden rounded-xl bg-gradient-to-br ${gradient} text-white ${compact ? 'p-1.5 sm:p-2' : 'p-2 sm:p-2.5'}`}
            style={{ boxShadow: `0 8px 22px -8px ${glow}` }}
        >
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/10 pointer-events-none" />
            <div className="relative flex items-center justify-between gap-1">
                <div className="min-w-0 flex-1">
                    <p className={`font-semibold uppercase tracking-wider text-white/85 truncate ${compact ? 'text-[8px]' : 'text-[9px] sm:text-[10px]'}`}>{label}</p>
                    <p
                        className={`mt-0.5 font-bold tabular-nums leading-tight break-all ${
                            compact ? 'text-[10px] sm:text-xs' : 'text-[11px] sm:text-sm md:text-base'
                        }`}
                        title={display}
                    >
                        {display}
                    </p>
                </div>
                <div className={`rounded-lg bg-white/15 ring-1 ring-white/20 shrink-0 ${compact ? 'p-1' : 'p-1 sm:p-1.5'} max-[380px]:hidden`}>
                    <Icon className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} strokeWidth={2} />
                </div>
            </div>
        </div>
    );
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

function parseOpDate(value) {
    const raw = String(value || '').trim();
    if (!raw) return null;
    const fr = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (fr) {
        return `${fr[3]}-${fr[2].padStart(2, '0')}-${fr[1].padStart(2, '0')}`;
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
    return null;
}

function monthKeyFromDate(iso) {
    return iso ? iso.slice(0, 7) : '';
}

function monthLabelFromKey(key) {
    if (!key || key.length < 7) return 'Sans date';
    const [y, m] = key.split('-');
    const d = new Date(Number(y), Number(m) - 1, 1);
    if (Number.isNaN(d.getTime())) return 'Sans date';
    const label = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Chronologique par date d'opération (mois) — ordre API, sans regroupement client. */
function rowsByOperationDate(rows) {
    const flat = [];
    let lastMonth = null;
    (rows || []).forEach((row) => {
        const month = monthKeyFromDate(parseOpDate(row.date));
        if (month !== lastMonth) {
            flat.push({ kind: 'month', key: month || 'none', label: monthLabelFromKey(month) });
            lastMonth = month;
        }
        flat.push({ kind: 'row', row });
    });
    return flat;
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

    return (
        <div className="flex flex-col flex-1 min-h-0 min-w-0 h-full overflow-hidden gap-2.5 sm:gap-3">
            <div className="shrink-0 space-y-2.5 lg:space-y-3 bg-slate-50 dark:bg-slate-950">
                <PageVisibilityHeader
                    title="Relevé de compte client"
                    visibility={visibility}
                />

                {visibility.showActions && (
                    <div className="flex-col gap-2 w-full flex">
                        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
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
                                        className="btn-primary text-[10px] sm:text-xs px-2 sm:px-3 py-2 justify-center"
                                    >
                                        <FileText className="w-3.5 h-3.5" /> {pdfBusy ? 'PDF…' : 'Envoyer PDF'}
                                    </button>
                                    <button type="button" onClick={() => openPrintable(rows, summary, filtersLabel)} className="btn-secondary text-[10px] sm:text-xs px-2 sm:px-3 py-2 justify-center">
                                        <Printer className="w-3.5 h-3.5" /> Imprimer
                                    </button>
                                </>
                            )}
                            <button type="button" onClick={() => navigate('/')} className="btn-muted text-[10px] sm:text-xs px-2 sm:px-3 py-2 justify-center">
                                <X className="w-3.5 h-3.5" /> Fermer
                            </button>
                        </div>
                    </div>
                )}

                {visibility.showKpi && (
                <div className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-1.5 w-full sm:max-w-[360px] sm:ml-auto xl:ml-auto">
                        <SummaryCard
                            compact
                            label="Imp"
                            value={summary.total_imp}
                            gradient="from-red-500 via-rose-600 to-red-800"
                            glow="rgba(220, 38, 38, 0.45)"
                            icon={AlertTriangle}
                        />
                        <SummaryCard
                            compact
                            label="Déva"
                            value={summary.total_deva}
                            gradient="from-violet-500 via-purple-600 to-indigo-900"
                            glow="rgba(124, 58, 237, 0.45)"
                            icon={Ban}
                        />
                        <SummaryCard
                            compact
                            label="Repo"
                            value={summary.total_repo}
                            gradient="from-amber-400 via-yellow-500 to-amber-600"
                            glow="rgba(217, 119, 6, 0.45)"
                            icon={Clock}
                        />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-1.5 sm:gap-2">
                        <SummaryCard
                            label="Total Débit"
                            value={summary.total_debit}
                            gradient="from-rose-500 via-red-600 to-rose-800"
                            glow="rgba(225, 29, 72, 0.4)"
                            icon={ArrowDownCircle}
                        />
                        <SummaryCard
                            label="Total Crédit"
                            value={summary.total_credit}
                            gradient="from-emerald-500 via-teal-600 to-green-800"
                            glow="rgba(16, 185, 129, 0.4)"
                            icon={ArrowUpCircle}
                        />
                        <SummaryCard
                            label="Total Encaissé"
                            value={summary.total_encaisse}
                            gradient="from-blue-600 via-brand-navy to-slate-900"
                            glow="rgba(30, 58, 95, 0.45)"
                            icon={BadgeCheck}
                        />
                        <SummaryCard
                            label="Coffre"
                            value={summary.total_coffre}
                            gradient="from-cyan-500 via-sky-600 to-blue-800"
                            glow="rgba(14, 165, 233, 0.4)"
                            icon={Vault}
                        />
                        <SummaryCard
                            label="Solde"
                            value={summary.solde}
                            gradient="from-orange-500 via-amber-600 to-orange-800"
                            glow="rgba(249, 115, 22, 0.4)"
                            icon={Scale}
                        />
                        <SummaryCard
                            label="Quantité"
                            value={summary.total_qte}
                            format="qty"
                            gradient="from-slate-600 via-slate-700 to-slate-900"
                            glow="rgba(71, 85, 105, 0.4)"
                            icon={Package}
                        />
                    </div>
                </div>
                )}

                {visibility.showFilters && (
                <div className="glass-card p-2 sm:p-2.5 shadow-card border border-slate-200/60 dark:border-slate-700/60 overflow-visible">
                    <div className="flex flex-wrap items-end gap-2">
                    <div className="shrink-0 pb-1">
                    <ExercicePills
                        tone="dark"
                        value={applied.exercice}
                        onChange={(exercice) => {
                            const next = scopedToExercice(filters, exercice);
                            setFilters(next);
                            setApplied(next);
                        }}
                    />
                    </div>
                    <div className="grid min-w-0 flex-1 grid-cols-2 xl:grid-cols-[minmax(6.2rem,0.7fr)_5.6rem_5.6rem_minmax(7.5rem,1fr)_minmax(6.5rem,0.8fr)_auto] gap-1.5 items-end">
                        <Field label="Mois">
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
                                className={filterClass}
                            >
                                {monthOptionsForExercice(filters.exercice || applied.exercice).map((m) => (
                                    <option key={m.value || 'all'} value={m.value}>{m.label}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="De">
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
                                className={dateFilterClass}
                            />
                        </Field>
                        <Field label="A">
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
                                className={dateFilterClass}
                            />
                        </Field>
                        <Field label="Nom Client">
                            <select value={filters.client_id} onChange={(e) => setFilter('client_id', e.target.value)} className={filterClass}>
                                <option value="">Tous les clients</option>
                                {clients.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </Field>
                        <div className="col-span-2 xl:col-span-1 min-w-0">
                            <Field label="Trésorerie">
                                <select
                                    value={filters.tresorerie}
                                    onChange={(e) => setFilter('tresorerie', e.target.value)}
                                    className={filterClass}
                                >
                                    <option value="">Toutes</option>
                                    {tresoreries.map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </Field>
                        </div>
                        <div className="col-span-2 xl:col-span-1 flex items-center justify-end gap-1.5 self-end">
                            <button type="button" onClick={handleSearch} className="p-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:text-brand-navy hover:bg-slate-50 dark:hover:bg-slate-800" title="Rechercher">
                                <Search className="w-4 h-4" />
                            </button>
                            <button type="button" onClick={load} disabled={loading} className="p-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:text-brand-navy hover:bg-slate-50 dark:hover:bg-slate-800" title="Actualiser">
                                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                            </button>
                            <button type="button" onClick={handleReset} className="p-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" title="Réinitialiser">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                    </div>
                </div>
                )}
            </div>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden glass-card shadow-card border border-slate-200/60 dark:border-slate-700/60">
                <div className="px-4 sm:px-5 py-2.5 bg-gradient-to-r from-brand-navy via-blue-800 to-slate-800 border-b border-white/10 shrink-0">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide">Relevé de compte</h3>
                </div>

                <div className="lg:hidden flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain">
                    <MobileCardList loading={loading} empty="Aucune opération pour ces critères">
                        {groupedRows.map((entry, idx) => {
                            if (entry.kind === 'month') {
                                return (
                                    <div
                                        key={`month-${entry.key}-${idx}`}
                                        className="px-3 py-2 rounded-lg bg-brand-navy text-white text-[11px] font-bold uppercase tracking-wide"
                                    >
                                        {entry.label}
                                    </div>
                                );
                            }
                            const row = entry.row;
                            const flags = [
                                row.paye ? 'Payé' : null,
                                row.devalide ? 'Dévalidé' : null,
                                row.impaye ? 'Impayé' : null,
                                row.reporte ? 'Reporté' : null,
                            ].filter(Boolean).join(' · ');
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
                                    fields={[
                                        { label: 'Date', value: row.date || '—' },
                                        { label: 'Ville liv.', value: row.ville_liv || '—' },
                                        { label: 'Qté', value: formatQty(row.qte) },
                                        { label: 'Débit', value: formatMontant(row.debit), className: 'font-semibold text-rose-700 dark:text-rose-400', wrap: true },
                                        { label: 'Crédit', value: formatMontant(row.credit), className: 'font-semibold text-emerald-700 dark:text-emerald-400', wrap: true },
                                        { label: 'Solde', value: (Number(row.solde) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), className: 'font-bold text-brand-navy dark:text-orange-400', wrap: true },
                                        { label: 'Type rég.', value: row.type_reg || '—' },
                                        { label: 'N° rég.', value: row.numero_reg || '—' },
                                        { label: 'Nom tiré', value: row.nom_tire || '—', wrap: true },
                                        { label: 'Date encaiss.', value: row.date_encaiss || '—' },
                                        ...(flags ? [{ label: 'Statut', value: flags, wrap: true }] : []),
                                    ]}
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
                                groupedRows.map((entry, idx) => {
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
            </div>
        </div>
    );
}
