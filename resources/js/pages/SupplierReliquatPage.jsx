import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer, X, RefreshCw, FileText } from 'lucide-react';
import api from '../lib/api';
import { downloadPdf, openPrintPreview } from '../lib/printDocument';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspaceOptional } from '../contexts/WorkspaceContext';
import { PageVisibilityToggles, usePageVisibility } from '../components/PageVisibility';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import TableChrome, { tableFilterClass, toolbarBtnPrimary, toolbarBtnSecondary, toolbarBtnGhost } from '../components/TableChrome';

const emptyFilters = {
    mois: '',
    supplier_id: '',
    client: '',
};

const emptyTotals = {
    count: 0,
    total_montant_bon: 0,
    total_reg: 0,
    total_reliquat: 0,
};

const columns = [
    'ID Fournisseur',
    'Nom Fournisseur',
    'ID Client',
    'Nom Client',
    'Total BA',
    'Total Rég',
    'Total Reliquat',
];

function rowKey(row) {
    return `${row.supplier_id}-${row.client_id || row.client}`;
}

function formatMontant(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatMois(mois) {
    if (!mois) return '';
    const [year, month] = mois.split('-');
    return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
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

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

const PRINT_LOGO = `<svg viewBox="0 0 48 48" width="46" height="46" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a5f"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
<rect width="48" height="48" rx="10" fill="url(#g)"/>
<rect x="8" y="26" width="7" height="14" fill="#fff" opacity=".9"/><rect x="17" y="20" width="6" height="20" fill="#fff" opacity=".9"/>
<rect x="25" y="24" width="6" height="16" fill="#fff" opacity=".9"/><rect x="33" y="28" width="7" height="12" fill="#fff" opacity=".9"/>
<text x="24" y="17" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-size="11" font-weight="900">BX</text>
<circle cx="40" cy="40" r="5" fill="#f97316"/></svg>`;

function buildPrintHtml({ rows, totals, filters }) {
    const now = new Date();
    const editedOn = now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    const editedAt = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    const body = rows.map((row, idx) => `<tr>
        <td class="c muted">${idx + 1}</td>
        <td class="c">${escapeHtml(row.supplier_id ?? '—')}</td>
        <td>${escapeHtml(row.fournisseur || '—')}</td>
        <td class="c">${escapeHtml(row.client_id ?? '—')}</td>
        <td>${escapeHtml(row.client || '—')}</td>
        <td class="num ba">${formatMontant(row.total_ba)}</td>
        <td class="num reg">${formatMontant(row.total_reg)}</td>
        <td class="num rel">${formatMontant(row.reliquat)}</td>
    </tr>`).join('');

    return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<title>Etat Reliquat Fournisseur — ${escapeHtml(editedOn)}</title>
<style>
@page{size:A4 landscape;margin:12mm 10mm 14mm;
  @bottom-left{content:"BatiXpert — Etat reliquat fournisseur";font:8px Arial,sans-serif;color:#94a3b8}
  @bottom-right{content:"Page " counter(page) " / " counter(pages);font:8px Arial,sans-serif;color:#94a3b8}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;padding:0}
body{font-family:"Segoe UI",Arial,sans-serif;color:#1e293b;font-size:10.5px;background:#e2e8f0}
.sheet{width:297mm;min-height:210mm;margin:0 auto;padding:12mm 10mm 14mm;background:#fff;box-shadow:0 10px 40px rgba(15,23,42,.18)}
.header{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:12px;border-bottom:3px solid #1e3a5f;position:relative}
.header:after{content:"";position:absolute;left:0;bottom:-3px;width:90px;height:3px;background:#f97316}
.brand{display:flex;align-items:center;gap:10px}
.brand-name{font-size:22px;font-weight:900;letter-spacing:.06em;color:#1e3a5f;line-height:1}
.brand-name b{color:#f97316}
.brand-tag{font-size:8.5px;color:#64748b;margin-top:4px;letter-spacing:.02em}
.doc{text-align:right}
.doc-title{font-size:15px;font-weight:800;color:#1e3a5f;text-transform:uppercase;letter-spacing:.08em}
.doc-sub{font-size:9px;color:#64748b;margin-top:3px}
.doc-meta{margin-top:8px;display:inline-grid;grid-template-columns:auto auto;gap:2px 10px;font-size:9px;text-align:left}
.doc-meta dt{color:#94a3b8;text-transform:uppercase;letter-spacing:.06em;font-size:8px;padding-top:1px}
.doc-meta dd{margin:0;font-weight:600;color:#334155}
.criteria{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 12px}
.criterion{border:1px solid #e2e8f0;border-left:3px solid #1e3a5f;border-radius:6px;padding:6px 9px;background:#f8fafc}
.criterion label{display:block;font-size:7.5px;text-transform:uppercase;letter-spacing:.1em;color:#94a3b8;font-weight:700}
.criterion div{font-size:10.5px;font-weight:700;color:#1e293b;margin-top:2px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
.kpi{border-radius:8px;padding:9px 10px;color:#fff}
.kpi label{display:block;font-size:7.5px;text-transform:uppercase;letter-spacing:.1em;opacity:.85;font-weight:700}
.kpi div{font-size:13px;font-weight:800;margin-top:3px;font-variant-numeric:tabular-nums}
.k1{background:#475569}.k2{background:#dc2626}.k3{background:#059669}.k4{background:#f97316}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
thead th{background:#1e3a5f;color:#fff;font-size:8px;text-transform:uppercase;letter-spacing:.08em;font-weight:700;padding:7px 6px;text-align:left;border:1px solid #1e3a5f}
thead th.num,thead th.c{text-align:center}
tbody td{padding:6px;border-bottom:1px solid #e2e8f0;border-left:1px solid #f1f5f9;border-right:1px solid #f1f5f9}
tbody tr:nth-child(even) td{background:#f8fafc}
tbody tr{page-break-inside:avoid}
td.c{text-align:center}td.num{text-align:right;white-space:nowrap;font-weight:700}
td.ba{color:#dc2626}td.reg{color:#059669}
td.rel{color:#f97316;font-weight:900;text-shadow:0 0 8px rgba(249,115,22,.45)}
td.muted{color:#94a3b8}
tfoot td{background:#0f172a;color:#fff;font-weight:800;padding:8px 6px;font-size:10.5px}
tfoot td.label{text-align:right;text-transform:uppercase;letter-spacing:.08em;font-size:8.5px}
tfoot td.ba{color:#fecaca;background:#7f1d1d}
tfoot td.reg{color:#a7f3d0;background:#064e3b}
tfoot td.hl{background:#ea580c;color:#fff}
.empty{text-align:center;padding:28px;color:#94a3b8;font-style:italic}
.note{margin-top:10px;font-size:8.5px;color:#64748b;line-height:1.5}
.signatures{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:28px;page-break-inside:avoid}
.sign{border:1px dashed #cbd5e1;border-radius:6px;height:70px;padding:6px 9px}
.sign label{font-size:8px;text-transform:uppercase;letter-spacing:.1em;color:#64748b;font-weight:700}
.footer{margin-top:18px;padding-top:8px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;font-size:8px;color:#94a3b8}
@media print{
  body{background:#fff}
  .sheet{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}
  .footer{display:none}
}
</style></head><body>
<div class="sheet">
  <div class="header">
    <div class="brand">${PRINT_LOGO}
      <div>
        <div class="brand-name">BATI<b>XPERT</b></div>
        <div class="brand-tag">Construisons l'avenir avec une gestion intelligente</div>
      </div>
    </div>
    <div class="doc">
      <div class="doc-title">Etat Reliquat Fournisseur</div>
      <div class="doc-sub">Totaux BA / règlements / reliquat par fournisseur et client</div>
      <dl class="doc-meta">
        <dt>Édité le</dt><dd>${escapeHtml(editedOn)} à ${escapeHtml(editedAt)}</dd>
        ${filters.editedBy ? `<dt>Édité par</dt><dd>${escapeHtml(filters.editedBy)}</dd>` : ''}
      </dl>
    </div>
  </div>

  <div class="criteria">
    <div class="criterion"><label>Période</label><div>${escapeHtml(filters.mois ? formatMois(filters.mois) : 'Tous les mois')}</div></div>
    <div class="criterion"><label>Fournisseur</label><div>${escapeHtml(filters.supplierName || 'Tous les fournisseurs')}</div></div>
    <div class="criterion"><label>Client</label><div>${escapeHtml(filters.client || 'Tous les clients')}</div></div>
  </div>

  <div class="kpis">
    <div class="kpi k1"><label>Lignes</label><div>${totals.count}</div></div>
    <div class="kpi k2"><label>Total BA</label><div>${formatMontant(totals.total_montant_bon)}</div></div>
    <div class="kpi k3"><label>Total Rég</label><div>${formatMontant(totals.total_reg)}</div></div>
    <div class="kpi k4"><label>Total Reliquat</label><div>${formatMontant(totals.total_reliquat)}</div></div>
  </div>

  <table>
    <thead><tr>
      <th class="c" style="width:26px">#</th>
      ${columns.map((c, i) => `<th class="${i >= 4 ? 'num' : i === 0 || i === 2 ? 'c' : ''}">${c}</th>`).join('')}
    </tr></thead>
    <tbody>${body || `<tr><td colspan="${columns.length + 1}" class="empty">Aucun reliquat pour ces critères</td></tr>`}</tbody>
    ${rows.length ? `<tfoot><tr>
      <td colspan="5" class="label">Total — ${totals.count} ligne(s)</td>
      <td class="num ba">${formatMontant(totals.total_montant_bon)}</td>
      <td class="num reg">${formatMontant(totals.total_reg)}</td>
      <td class="num hl">${formatMontant(totals.total_reliquat)}</td>
    </tr></tfoot>` : ''}
  </table>

  <p class="note">Total BA : somme des bons d'achat avec reliquat. Total Rég : règlements effectifs (hors impayés / dévalidés / reportés). Total Reliquat : Total Rég − Total BA.</p>

  <div class="signatures">
    <div class="sign"><label>Établi par</label></div>
    <div class="sign"><label>Visa comptabilité</label></div>
    <div class="sign"><label>Visa direction</label></div>
  </div>

  <div class="footer">
    <span>BatiXpert — Etat reliquat fournisseur</span>
    <span>Édité le ${escapeHtml(editedOn)} à ${escapeHtml(editedAt)}</span>
  </div>
</div>
</body></html>`;
}

function printOptions(filters) {
    return {
        title: 'Etat reliquat fournisseur',
        filename: `etat-reliquat-${filters.mois || new Date().toISOString().slice(0, 10)}`,
    };
}

export const RELEVE_BOOTSTRAP_KEY = 'batixpert_supplier_releve_bootstrap';

function buildReleveBootstrap(row, mois) {
    const bootstrap = {
        supplier_id: row.supplier_id ? String(row.supplier_id) : '',
        client_id: row.client_id ? String(row.client_id) : '',
        client_livres: (row.client && row.client !== '—') ? [row.client] : [],
        date_from: '',
        date_to: '',
    };
    if (mois && /^\d{4}-\d{2}$/.test(mois)) {
        const [year, month] = mois.split('-').map(Number);
        const lastDay = new Date(year, month, 0).getDate();
        bootstrap.date_from = `${mois}-01`;
        bootstrap.date_to = `${mois}-${String(lastDay).padStart(2, '0')}`;
    }
    return bootstrap;
}

function buildRelevePath(bootstrap) {
    const qs = new URLSearchParams();
    if (bootstrap.supplier_id) qs.set('supplier_id', bootstrap.supplier_id);
    if (bootstrap.client_id) qs.set('client_id', bootstrap.client_id);
    (bootstrap.client_livres || []).forEach((name) => qs.append('client_livres', name));
    if (bootstrap.date_from) qs.set('date_from', bootstrap.date_from);
    if (bootstrap.date_to) qs.set('date_to', bootstrap.date_to);
    const query = qs.toString();
    return query ? `/fournisseurs/releve-compte?${query}` : '/fournisseurs/releve-compte';
}

export default function SupplierReliquatPage() {
    const visibility = usePageVisibility({ actions: true, kpi: false, filters: true });
    const navigate = useNavigate();
    const workspace = useWorkspaceOptional();
    const { user } = useAuth();
    const [filters, setFilters] = useState(emptyFilters);
    const [suppliers, setSuppliers] = useState([]);
    const [clients, setClients] = useState([]);
    const [rows, setRows] = useState([]);
    const [totals, setTotals] = useState(emptyTotals);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [pdfBusy, setPdfBusy] = useState(false);
    const [selected, setSelected] = useState(() => new Set());

    const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

    const load = useCallback(() => {
        setLoading(true);
        setError('');
        const params = {};
        if (filters.mois) params.mois = filters.mois;
        if (filters.supplier_id) params.supplier_id = filters.supplier_id;
        if (filters.client) params.client = filters.client;

        api.get('/supplier-reliquats', { params })
            .then((r) => {
                setRows(r.data.data ?? []);
                setTotals({ ...emptyTotals, ...(r.data.meta ?? {}) });
            })
            .catch((err) => {
                setRows([]);
                setTotals(emptyTotals);
                setError(err.response?.data?.message || 'Impossible de charger l\'état reliquat.');
            })
            .finally(() => setLoading(false));
    }, [filters]);

    useEffect(() => {
        Promise.all([
            api.get('/suppliers', { params: { all: 1 } }),
            api.get('/clients', { params: { all: 1 } }),
        ])
            .then(([suppliersRes, clientsRes]) => {
                setSuppliers(suppliersRes.data.data ?? []);
                setClients(clientsRes.data.data ?? []);
            })
            .catch(() => {
                setSuppliers([]);
                setClients([]);
            });
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    // Les filtres changent la liste : on repart sans sélection.
    useEffect(() => {
        setSelected(new Set());
    }, [filters]);

    const selectedRows = useMemo(() => rows.filter((r) => selected.has(rowKey(r))), [rows, selected]);
    const hasSelection = selectedRows.length > 0;
    const allChecked = rows.length > 0 && selectedRows.length === rows.length;

    const toggleRow = (row) => {
        setSelected((prev) => {
            const next = new Set(prev);
            const key = rowKey(row);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const toggleAll = () => {
        setSelected(allChecked ? new Set() : new Set(rows.map(rowKey)));
    };

    // Impression : lignes cochées si présentes, sinon toutes les lignes affichées.
    const printRows = hasSelection ? selectedRows : rows;
    const printTotals = hasSelection
        ? {
            count: selectedRows.length,
            total_montant_bon: selectedRows.reduce((sum, r) => sum + (Number(r.total_ba) || 0), 0),
            total_reg: selectedRows.reduce((sum, r) => sum + (Number(r.total_reg) || 0), 0),
            total_reliquat: selectedRows.reduce((sum, r) => sum + (Number(r.reliquat) || 0), 0),
        }
        : totals;
    const printClient = hasSelection
        ? [...new Set(selectedRows.map((r) => r.client).filter((c) => c && c !== '—'))].join(', ')
        : filters.client;

    const supplierName = suppliers.find((s) => String(s.id) === String(filters.supplier_id))?.name;

    const printHtml = () => buildPrintHtml({
        rows: printRows,
        totals: printTotals,
        filters: {
            mois: filters.mois,
            supplierName,
            client: printClient,
            editedBy: user?.name,
        },
    });

    const handlePrint = () => openPrintPreview(printHtml(), printOptions(filters));

    const handlePdf = () => {
        setPdfBusy(true);
        downloadPdf(printHtml(), printOptions(filters))
            .catch(() => window.alert('Impossible de générer le PDF.'))
            .finally(() => setPdfBusy(false));
    };

    const openReleveDetail = (row) => {
        const bootstrap = buildReleveBootstrap(row, filters.mois);
        try {
            sessionStorage.setItem(RELEVE_BOOTSTRAP_KEY, JSON.stringify(bootstrap));
        } catch {
            /* ignore quota / private mode */
        }
        const path = buildRelevePath(bootstrap);
        if (workspace?.openSide?.(path)) return;
        navigate(path);
    };

    return (
        <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-3">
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

            {error && (
                <div className="shrink-0 px-4 py-2.5 rounded-xl text-sm border bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
                    {error}
                </div>
            )}

            <TableChrome
                title="Tableau Etat Reliquat"
                count={totals.count}
                tone="orange"
                visibility={visibility}
                className="flex-1 min-h-0 min-w-0"
                actions={(
                    <>
                        {visibility.canImprimer && (
                            <>
                                <button type="button" onClick={handlePdf} disabled={loading || pdfBusy} className={toolbarBtnSecondary}>
                                    <FileText className="w-3.5 h-3.5" /> {pdfBusy ? 'PDF…' : 'PDF'}
                                </button>
                                <button type="button" onClick={handlePrint} disabled={loading} className={toolbarBtnPrimary}>
                                    <Printer className="w-3.5 h-3.5" /> Imprimer
                                </button>
                            </>
                        )}
                        {hasSelection && (
                            <span className="text-[11px] font-semibold text-amber-100 tabular-nums">
                                {selectedRows.length} cochée(s)
                            </span>
                        )}
                        <button type="button" onClick={() => navigate('/')} className={toolbarBtnGhost}>
                            <X className="w-3.5 h-3.5" /> Fermer
                        </button>
                    </>
                )}
                filters={(
                    <>
                        <input type="month" value={filters.mois} onChange={(e) => setFilter('mois', e.target.value)} className={`${tableFilterClass} w-32`} title="Mois" />
                        <select value={filters.supplier_id} onChange={(e) => setFilter('supplier_id', e.target.value)} className={`${tableFilterClass} w-40`} title="Fournisseur">
                            <option value="" className="text-slate-900">Tous les fournisseurs</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id} className="text-slate-900">{s.name}</option>
                            ))}
                        </select>
                        <select value={filters.client} onChange={(e) => setFilter('client', e.target.value)} className={`${tableFilterClass} w-36`} title="Client">
                            <option value="" className="text-slate-900">Tous les clients</option>
                            {clients.map((c) => (
                                <option key={c.id} value={c.name} className="text-slate-900">{c.name}</option>
                            ))}
                        </select>
                        <button type="button" onClick={load} disabled={loading} className={toolbarBtnGhost} title="Actualiser">
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <button type="button" onClick={() => setFilters(emptyFilters)} className={toolbarBtnGhost} title="Réinitialiser">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </>
                )}
            >
                <div className="lg:hidden flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    {!loading && rows.length > 0 && (
                        <div className="mx-2.5 mt-2.5 mb-1 rounded-2xl border border-orange-200/70 dark:border-orange-800/50 bg-orange-50/80 dark:bg-orange-950/20 px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300">Totaux</p>
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                    Tout
                                    <input
                                        type="checkbox"
                                        checked={allChecked}
                                        disabled={loading || rows.length === 0}
                                        onChange={toggleAll}
                                        className="w-4 h-4 accent-orange-500 cursor-pointer"
                                    />
                                </label>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                                <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 px-2 py-1.5 text-center">
                                    <p className="text-[9px] font-bold uppercase text-slate-400">BA</p>
                                    <p className="text-[12px] font-bold tabular-nums text-red-600 dark:text-red-400">{formatMontant(totals.total_montant_bon)}</p>
                                </div>
                                <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 px-2 py-1.5 text-center">
                                    <p className="text-[9px] font-bold uppercase text-slate-400">Rég</p>
                                    <p className="text-[12px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{formatMontant(totals.total_reg)}</p>
                                </div>
                                <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 px-2 py-1.5 text-center">
                                    <p className="text-[9px] font-bold uppercase text-slate-400">Reliquat</p>
                                    <p className="text-[12px] font-extrabold tabular-nums text-orange-500 dark:text-orange-400">{formatMontant(totals.total_reliquat)}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    <MobileCardList loading={loading} empty="Aucun reliquat pour ces critères">
                        {rows.map((row) => (
                            <MobileRecordCard
                                key={rowKey(row)}
                                title={row.fournisseur || '—'}
                                subtitle={row.client || '—'}
                                onOpen={() => openReleveDetail(row)}
                                metrics={[
                                    { label: 'Total BA', value: formatMontant(row.total_ba), className: 'text-red-600 dark:text-red-400' },
                                    { label: 'Total Rég', value: formatMontant(row.total_reg), className: 'text-emerald-600 dark:text-emerald-400' },
                                    { label: 'Reliquat', value: formatMontant(row.reliquat), className: 'text-orange-500 dark:text-orange-400' },
                                ]}
                                fields={[
                                    { label: 'ID Frns', value: row.supplier_id ?? '—' },
                                    { label: 'ID Client', value: row.client_id ?? '—', full: true },
                                ]}
                                footer={(
                                    <label className="flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
                                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Impression</span>
                                        <input
                                            type="checkbox"
                                            checked={selected.has(rowKey(row))}
                                            onChange={() => toggleRow(row)}
                                            className="w-5 h-5 accent-orange-500 cursor-pointer"
                                        />
                                    </label>
                                )}
                            />
                        ))}
                    </MobileCardList>
                </div>
                <div className="hidden lg:block flex-1 min-h-0 overflow-auto">
                    <table className="w-full text-sm min-w-[900px]">
                        <thead className="sticky top-0 z-10">
                            <tr className="bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-300 dark:border-slate-600">
                                <th className="px-3 py-3 w-10 text-center bg-slate-100 dark:bg-slate-800">
                                    <input
                                        type="checkbox"
                                        checked={allChecked}
                                        disabled={loading || rows.length === 0}
                                        onChange={toggleAll}
                                        title="Tout cocher / décocher pour l'impression"
                                        className="w-4 h-4 accent-orange-500 cursor-pointer"
                                    />
                                </th>
                                {columns.map((h) => (
                                    <th key={h} className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-300 whitespace-nowrap text-center bg-slate-100 dark:bg-slate-800">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(6)].map((_, i) => (
                                    <tr key={i}>
                                        <td className="px-3 py-3" />
                                        {columns.map((__, j) => (
                                            <td key={j} className="px-3 py-3 text-center">
                                                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[70px]" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : rows.length ? (
                                rows.map((row) => (
                                    <tr
                                        key={rowKey(row)}
                                        onClick={() => openReleveDetail(row)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                openReleveDetail(row);
                                            }
                                        }}
                                        tabIndex={0}
                                        title="Ouvrir le relevé de compte fournisseur"
                                        className="cursor-pointer hover:bg-orange-50/60 dark:hover:bg-slate-800/60 focus:outline-none focus:bg-orange-50 dark:focus:bg-slate-800"
                                    >
                                        <td className="px-3 py-2.5 text-center" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                                            <input
                                                type="checkbox"
                                                checked={selected.has(rowKey(row))}
                                                onChange={() => toggleRow(row)}
                                                title="Cocher pour l'impression"
                                                className="w-4 h-4 accent-orange-500 cursor-pointer"
                                            />
                                        </td>
                                        <td className="px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300">{row.supplier_id ?? '—'}</td>
                                        <td className="px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white">{row.fournisseur || '—'}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300">{row.client_id ?? '—'}</td>
                                        <td className="px-3 py-2.5 text-center text-slate-700 dark:text-slate-200">{row.client || '—'}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-red-600 dark:text-red-400">{formatMontant(row.total_ba)}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">{formatMontant(row.total_reg)}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]">{formatMontant(row.reliquat)}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-slate-400">
                                        Aucun reliquat pour ces critères
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        {!loading && rows.length > 0 && (
                            <tfoot className="sticky bottom-0">
                                <tr className="bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-300 dark:border-slate-600 font-bold">
                                    <td colSpan={5} className="px-3 py-3 text-right text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">Total</td>
                                    <td className="px-3 py-3 text-center tabular-nums text-red-600 dark:text-red-400">{formatMontant(totals.total_montant_bon)}</td>
                                    <td className="px-3 py-3 text-center tabular-nums text-emerald-600 dark:text-emerald-400">{formatMontant(totals.total_reg)}</td>
                                    <td className="px-3 py-3 text-center tabular-nums font-extrabold text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.65)]">{formatMontant(totals.total_reliquat)}</td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </TableChrome>
        </div>
    );
}
