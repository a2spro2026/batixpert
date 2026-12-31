import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Plus, XCircle, Eye, Pencil, Trash2, Printer, FileText, X, Package, Wallet, Scale } from 'lucide-react';
import api from '../lib/api';
import { openPrintPreview } from '../lib/printDocument';
import { useChauffeurs } from '../hooks/useChauffeurs';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import { usePageVisibility, PageVisibilityToggles } from '../components/PageVisibility';
import TableChrome, { TableKpiChip, tableFilterClass, toolbarBtnPrimary, toolbarBtnSecondary } from '../components/TableChrome';
import ExercicePills, { currentExercice } from '../components/ExercicePills';
import PaginationBar from '../components/PaginationBar';
import { namesMatch } from '../lib/nameMatch';

const PER_PAGE = 50;

const UNIT_OPTIONS = ['', 'Kg', 'U', 'Sac', 'ML', 'M²', 'M³', 'Tn', 'M'];
const REGLEMENT_OPTIONS = ['', 'Esp', 'Chq', 'Eff', 'Vir', 'Vers'];
const ECHEANCE_OPTIONS = ['', '45 Jrs', '60 Jrs', '90 Jrs', '120 Jrs'];

const emptyHeader = {
    supplier_id: '',
    order_date: '',
    city: '',
    client_livre: '',
    reglement: '',
    echeance: '',
    bc_number: '',
    chauffeur: '',
    matricule: '',
};

const emptyLine = () => ({
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    product_id: '',
    article_ref: '',
    description: '',
    unit: '',
    quantity: '1',
    unit_price: '',
});

const emptyTableFilters = {
    exercice: currentExercice(),
    month: '',
    supplier_id: '',
    client_id: '',
};

function matchesOrderMonth(row, month) {
    if (!month) return true;
    const raw = row.order_date_raw || '';
    return raw.startsWith(month);
}

function matchesExercice(row, exercice) {
    if (!exercice) return true;
    const raw = row.order_date_raw || '';
    return raw.startsWith(`${exercice}-`);
}

function Field({ label, children, className = '' }) {
    return (
        <div className={`min-w-0 ${className}`}>
            <label className="field-label field-label-compact">{label}</label>
            {children}
        </div>
    );
}

const inputClass =
    'w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-1.5 py-1 text-[11px] text-center outline-none focus:ring-1 focus:ring-brand-navy/30 focus:border-brand-navy transition-all';
const readOnlyClass =
    'w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 px-1.5 py-1 text-[11px] text-center cursor-not-allowed';
const tableInput =
    'w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-1.5 py-1 text-[11px] text-center outline-none focus:ring-1 focus:ring-brand-navy/30 focus:border-brand-navy';
const lineInputMobile = tableInput.replace('py-1 text-[11px]', 'py-2 text-[13px]');
const lineDescMobile = lineInputMobile.replace('text-center', 'text-left');
const lineReadOnlyMobile = readOnlyClass.replace('py-1 text-[11px]', 'py-2 text-[13px]');

function formatMontant(value) {
    return (Number(value) || 0).toFixed(2);
}

function formatMontantDisplay(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function lineSubtotal(line) {
    const qty = parseFloat(String(line.quantity).replace(',', '.')) || 0;
    const price = parseFloat(String(line.unit_price).replace(',', '.')) || 0;
    return (qty * price).toFixed(2);
}

/** Le total ligne (qté × P/U) est le TTC. HT = TTC / 1,20, TVA = TTC − HT. */
function amountsFromTtc(value) {
    const ttc = Math.round((Number(value) || 0) * 100) / 100;
    const ht = Math.round((ttc / 1.2) * 100) / 100;
    return {
        ht: ht.toFixed(2),
        tva: (Math.round((ttc - ht) * 100) / 100).toFixed(2),
        ttc: ttc.toFixed(2),
    };
}

function orderTotalQuantity(order) {
    if (order.items?.length) {
        return order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    }

    return Number(order.quantity) || 0;
}

function paymentsPrintHtml(payments) {
    if (!payments?.length) return '';
    const rows = payments.map((p) => `<tr>
<td>${p.payment_date || '—'}</td>
<td>${p.reference || '—'}</td>
<td>${p.reglement || '—'}</td>
<td>${p.numero || '—'}</td>
<td>${p.tresorerie || '—'}</td>
<td><strong>${formatMontant(p.amount)}</strong></td>
</tr>`).join('');
    return `<h2 style="font-size:14px;margin-top:20px;color:#1e3a5f">Règlements</h2>
<table><thead><tr><th>Date</th><th>Réf</th><th>Type</th><th>N°</th><th>Trésorerie</th><th>Montant</th></tr></thead>
<tbody>${rows}</tbody></table>`;
}

function buildBonHtml(row) {
    const itemsRows = (row.items?.length ? row.items : [{
        article_ref: row.article_ref,
        description: row.designation,
        unit: row.unit,
        quantity: row.quantity,
        unit_price: row.unit_price,
        total: row.subtotal,
    }]).map((i) => `<tr>
<td>${i.article_ref || '—'}</td>
<td>${i.description || '—'}</td>
<td>${i.unit || '—'}</td>
<td>${i.quantity ?? '—'}</td>
<td>${formatMontant(i.unit_price)}</td>
<td><strong>${formatMontant(i.total)}</strong></td>
</tr>`).join('');

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Bon ${row.reference}</title>
<style>body{font-family:Arial,sans-serif;padding:32px;color:#1e293b}h1{color:#1e3a5f;font-size:22px}
table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #e2e8f0;padding:8px;font-size:12px;text-align:center}
th{background:#f8fafc;font-weight:700}.badge{background:#fff7ed;color:#ea580c;padding:4px 10px;border-radius:999px;font-weight:700}
</style></head><body>
<h1>BATIXPERT — Bon d'Achat <span class="badge">${row.reference}</span></h1>
<table>
<tr><th>Date</th><td>${row.order_date || '—'}</td><th>Fournisseur</th><td>${row.fournisseur || '—'}</td></tr>
<tr><th>N° Frns</th><td>${row.bc_number || '—'}</td><th>Client Livré</th><td>${row.client_livre || '—'}</td></tr>
<tr><th>Ville Livraison</th><td>${row.city || '—'}</td><th>Type Rég / Échéance</th><td>${row.reglement || '—'} / ${row.echeance || '—'}</td></tr>
<tr><th>Chauffeur</th><td>${row.chauffeur || '—'}</td><th>Matricule</th><td>${row.matricule || '—'}</td></tr>
</table>
<table>
<thead><tr><th>Réf</th><th>Désignation</th><th>U</th><th>Qté</th><th>P/U</th><th>Total</th></tr></thead>
<tbody>${itemsRows}</tbody>
</table>
<p style="text-align:right;font-weight:700;margin-top:12px">HT : ${formatMontant(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).ht)}</p>
<p style="text-align:right;font-weight:700;margin-top:4px">TVA : ${formatMontant(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).tva)}</p>
<p style="text-align:right;font-weight:700;margin-top:4px">TTC : ${formatMontant(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).ttc)}</p>
<p style="text-align:right;margin-top:4px">Solde : ${formatMontant(row.solde ?? 0)} · Reliquat : ${formatMontant(row.reliquat ?? 0)}</p>
${paymentsPrintHtml(row.payments)}
</body></html>`;
}

function openPrintable(row) {
    openPrintPreview(buildBonHtml(row), { title: `Bon d'achat ${row.reference || ''}`, filename: `bon-achat-${row.reference || row.id}` });
}

function ActionBtn({ title, onClick, icon: Icon, color = 'slate' }) {
    const colors = {
        blue: 'hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400',
        amber: 'hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-900/30 dark:hover:text-amber-400',
        red: 'hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400',
        slate: 'hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200',
        orange: 'hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/30 dark:hover:text-orange-400',
    };
    return (
        <button type="button" title={title} onClick={onClick} className={`p-1.5 rounded-lg text-slate-400 transition-colors ${colors[color]}`}>
            <Icon className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
    );
}

function PaymentsTable({ payments, solde = 0, reliquat = 0 }) {
    if (!payments?.length) return null;
    const totalPaye = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-3 py-2 bg-emerald-50 dark:bg-emerald-900/20 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">Règlements</p>
                <p className="text-[11px] font-semibold tabular-nums text-emerald-800 dark:text-emerald-300">
                    Total payé : {formatMontantDisplay(totalPaye)}
                    <span className="mx-2 text-emerald-700/40">·</span>
                    Solde : {formatMontantDisplay(solde)}
                    <span className="mx-2 text-emerald-700/40">·</span>
                    Reliquat : <span className={Number(reliquat) > 0 ? 'text-sky-700 dark:text-sky-300' : ''}>{formatMontantDisplay(reliquat)}</span>
                </p>
            </div>
            <div className="min-w-0 overflow-x-auto">
                <table className="w-full text-sm min-w-[720px]">
                    <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                            {['Date', 'Réf', 'Type', 'N°', 'Trésorerie', 'Montant'].map((h) => (
                                <th key={h} className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {payments.map((p) => (
                            <tr key={p.id} className="bg-white dark:bg-slate-900">
                                <td className="px-3 py-2 text-center text-slate-600 dark:text-slate-300">{p.payment_date || '—'}</td>
                                <td className="px-3 py-2 text-center font-mono text-xs font-semibold text-brand-navy dark:text-blue-300">{p.reference || '—'}</td>
                                <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">{p.reglement || '—'}</td>
                                <td className="px-3 py-2 text-center text-slate-600 dark:text-slate-300">{p.numero || '—'}</td>
                                <td className="px-3 py-2 text-center font-semibold text-slate-800 dark:text-white">{p.tresorerie || '—'}</td>
                                <td className="px-3 py-2 text-center tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{formatMontantDisplay(p.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function ViewModal({ row, onClose }) {
    if (!row) return null;

    const items = row.items?.length
        ? row.items
        : [{
            article_ref: row.article_ref,
            description: row.designation,
            quantity: row.quantity,
            unit_price: row.unit_price,
            total: row.subtotal ?? row.montant,
        }];

    const total = items.reduce((sum, i) => sum + (Number(i.total) || 0), 0);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <div
                className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-brand-navy to-blue-800 shrink-0">
                    <div>
                        <p className="text-[10px] text-blue-200 uppercase tracking-wider">Bon d&apos;Achat</p>
                        <h3 className="text-white font-bold">{row.reference}</h3>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto min-h-0 flex-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {[
                            ['Date Bon', row.order_date],
                            ['N° Bon', row.reference],
                            ['Nom Fournisseur', row.fournisseur],
                            ['Client Livré', row.client_livre],
                        ].map(([label, value]) => (
                            <div key={label} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
                                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-white">{value || '—'}</p>
                            </div>
                        ))}
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div className="min-w-0 overflow-x-auto">
                            <table className="w-full text-sm min-w-[640px]">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                        {['Réf', 'Désignation', 'Qte', 'P/U', 'Total'].map((h) => (
                                            <th key={h} className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {items.map((i, idx) => (
                                        <tr key={i.id || idx} className="bg-white dark:bg-slate-900">
                                            <td className="px-3 py-2 text-center font-mono text-xs font-semibold text-brand-navy dark:text-blue-300">{i.article_ref || '—'}</td>
                                            <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">{i.description || '—'}</td>
                                            <td className="px-3 py-2 text-center tabular-nums text-slate-700 dark:text-slate-200">
                                                {(Number(i.quantity) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 })}
                                            </td>
                                            <td className="px-3 py-2 text-center tabular-nums font-medium text-slate-800 dark:text-white">{formatMontantDisplay(i.unit_price)}</td>
                                            <td className="px-3 py-2 text-center tabular-nums font-semibold text-brand-navy dark:text-orange-400">{formatMontantDisplay(i.total)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700">
                                        <td colSpan={4} className="px-3 py-2.5 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Total</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-bold text-brand-navy dark:text-orange-400">{formatMontantDisplay(total || row.total_ttc || row.subtotal || row.montant)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        {[
                            ['HT', amountsFromTtc(total || row.total_ttc || row.subtotal || row.montant).ht],
                            ['TVA', amountsFromTtc(total || row.total_ttc || row.subtotal || row.montant).tva],
                            ['TTC', amountsFromTtc(total || row.total_ttc || row.subtotal || row.montant).ttc],
                        ].map(([label, value]) => (
                            <div key={label} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
                                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800 dark:text-white">{formatMontantDisplay(value)}</p>
                            </div>
                        ))}
                    </div>

                    <PaymentsTable payments={row.payments} solde={row.solde} reliquat={row.reliquat} />
                </div>

                <div className="flex gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 shrink-0">
                    <button type="button" onClick={() => openPrintable(row)} className="btn-primary text-xs flex-1">
                        <Printer className="w-3.5 h-3.5" /> Imprimer
                    </button>
                    <button type="button" onClick={onClose} className="btn-danger text-xs flex-1">
                        <XCircle className="w-3.5 h-3.5" /> Fermer
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function BonAchatsPage() {
    const visibility = usePageVisibility({ actions: true, kpi: true, filters: true });
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const openedNew = useRef(false);
    const [form, setForm] = useState(emptyHeader);
    const [lines, setLines] = useState([emptyLine()]);
    const [rows, setRows] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [clients, setClients] = useState([]);
    const [products, setProducts] = useState([]);
    const [meta, setMeta] = useState({ next_ref: '—', date: '—', total_reglements: 0, reliquat: 0 });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [viewRow, setViewRow] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [tableFilters, setTableFilters] = useState(emptyTableFilters);

    const filteredRows = useMemo(() => rows.filter((row) => {
        if (!matchesExercice(row, tableFilters.exercice)) return false;
        if (!matchesOrderMonth(row, tableFilters.month)) return false;
        if (tableFilters.supplier_id && String(row.supplier_id) !== String(tableFilters.supplier_id)) return false;
        if (tableFilters.client_id) {
            const clientName = clients.find((c) => String(c.id) === String(tableFilters.client_id))?.name || '';
            // "Ste Techno Cim" ≡ "Ste TechnoCim" (espaces / casse ignorés, comme le relevé)
            if (clientName && !namesMatch(row.client_livre, clientName)) return false;
        }
        return true;
    }), [rows, tableFilters, clients]);

    // Pagination (50 bons par page) — les filtres et KPI restent calculés sur tous les bons
    const [page, setPage] = useState(1);
    const lastPage = Math.max(Math.ceil(filteredRows.length / PER_PAGE), 1);
    const safePage = Math.min(page, lastPage);
    const pagedRows = useMemo(
        () => filteredRows.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
        [filteredRows, safePage],
    );
    useEffect(() => { setPage(1); }, [tableFilters]);

    const hasTableFilters = Boolean(tableFilters.month || tableFilters.supplier_id || tableFilters.client_id);

    const totalQteBon = useMemo(
        () => lines.reduce((sum, l) => sum + (parseFloat(String(l.quantity).replace(',', '.')) || 0), 0),
        [lines],
    );

    const totalBon = useMemo(
        () => lines.reduce((sum, l) => sum + (parseFloat(lineSubtotal(l)) || 0), 0).toFixed(2),
        [lines],
    );

    const bonAmounts = useMemo(() => amountsFromTtc(totalBon), [totalBon]);

    const totalQteBons = useMemo(
        () => filteredRows.reduce((sum, row) => sum + orderTotalQuantity(row), 0),
        [filteredRows],
    );

    const totalMontantBons = useMemo(
        () => filteredRows.reduce((sum, row) => sum + (Number(row.subtotal ?? row.montant) || 0), 0),
        [filteredRows],
    );

    // Reliquat = total règlements − total bons (ex. 142300 − 140000 = 2300).
    const reliquat = useMemo(() => {
        if (meta.reliquat != null && meta.reliquat !== '') {
            return Number(meta.reliquat) || 0;
        }
        const totalBons = rows.reduce((sum, row) => sum + (Number(row.subtotal ?? row.montant) || 0), 0);
        const totalReg = Number(meta.total_reglements) || 0;
        return Math.round((totalReg - totalBons) * 100) / 100;
    }, [meta.reliquat, meta.total_reglements, rows]);

    const load = useCallback(() => {
        setLoading(true);
        Promise.all([
            api.get('/purchase-orders', { params: { all: 1 } }),
            api.get('/suppliers', { params: { all: 1 } }),
            api.get('/clients', { params: { all: 1 } }),
            api.get('/products', { params: { all: 1 } }),
        ])
            .then(([ordersRes, suppliersRes, clientsRes, productsRes]) => {
                setRows(ordersRes.data.data ?? []);
                setMeta(ordersRes.data.meta ?? { next_ref: '—', date: '—', total_reglements: 0, reliquat: 0 });
                setSuppliers(suppliersRes.data.data ?? []);
                setClients(clientsRes.data.data ?? []);
                setProducts(productsRes.data.data ?? []);
            })
            .catch(() => setRows([]))
            .finally(() => setLoading(false));
    }, []);

    const { chauffeurs, resolveMatricule, reloadChauffeurs } = useChauffeurs();

    useEffect(() => {
        setForm((f) => ({ ...f, order_date: new Date().toISOString().slice(0, 10) }));
        load();
    }, [load]);

    const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

    const onChauffeurChange = (value) => {
        const matricule = resolveMatricule(value);
        setForm((f) => ({
            ...f,
            chauffeur: value,
            ...(matricule ? { matricule } : {}),
        }));
    };

    const updateLine = (key, patch) => {
        setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    };

    const handleSelectProduct = (lineKey, productId) => {
        const product = products.find((p) => String(p.id) === String(productId));
        if (!product) {
            updateLine(lineKey, { product_id: '', article_ref: '', description: '', unit: '' });
            return;
        }
        updateLine(lineKey, {
            product_id: product.id,
            article_ref: product.article_id || product.reference || '',
            description: product.name || '',
            unit: product.unit || '',
        });
    };

    const linesScrollRef = useRef(null);
    const pendingLineKey = useRef(null);

    const addLine = () => {
        const line = emptyLine();
        pendingLineKey.current = line.key;
        setLines((prev) => [...prev, line]);
    };

    useEffect(() => {
        const key = pendingLineKey.current;
        if (!key) return;
        pendingLineKey.current = null;
        const root = linesScrollRef.current;
        if (!root) return;
        requestAnimationFrame(() => {
            const row = root.querySelector(`[data-line-key="${key}"]`);
            row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            const focusable = row?.querySelector('select, input');
            if (focusable instanceof HTMLElement) focusable.focus({ preventScroll: true });
        });
    }, [lines]);

    const removeLine = (key) => {
        setLines((prev) => (prev.length <= 1 ? [emptyLine()] : prev.filter((l) => l.key !== key)));
    };

    const resetForm = (reload = true) => {
        setForm({ ...emptyHeader, order_date: new Date().toISOString().slice(0, 10) });
        setLines([emptyLine()]);
        setEditingId(null);
        setError('');
        setFormOpen(false);
        if (reload) {
            load();
            reloadChauffeurs();
        }
    };

    const handleNewBon = () => {
        setForm({ ...emptyHeader, order_date: new Date().toISOString().slice(0, 10) });
        setLines([emptyLine()]);
        setEditingId(null);
        setError('');
        load();
        reloadChauffeurs();
        setFormOpen(true);
    };

    useEffect(() => {
        if (openedNew.current || params.get('nouveau') !== '1') return;
        openedNew.current = true;
        handleNewBon();
        const next = new URLSearchParams(params);
        next.delete('nouveau');
        setParams(next, { replace: true });
    }, [params, setParams]);

    const handleClose = () => {
        resetForm(false);
        navigate('/');
    };

    const closeFormPanel = () => {
        setForm({ ...emptyHeader, order_date: new Date().toISOString().slice(0, 10) });
        setLines([emptyLine()]);
        setEditingId(null);
        setError('');
        setFormOpen(false);
    };

    const fillForm = (row) => {
        setForm({
            supplier_id: row.supplier_id || '',
            order_date: row.order_date_raw || '',
            city: row.city || '',
            client_livre: row.client_livre || '',
            reglement: row.reglement || '',
            echeance: row.echeance || '',
            bc_number: row.bc_number || '',
            chauffeur: row.chauffeur || '',
            matricule: row.matricule || '',
        });
        if (row.items?.length) {
            setLines(row.items.map((i) => ({
                key: `edit-${i.id}`,
                product_id: i.product_id || '',
                article_ref: i.article_ref || '',
                description: i.description || '',
                unit: i.unit || '',
                quantity: i.quantity != null ? String(i.quantity) : '1',
                unit_price: i.unit_price != null ? String(i.unit_price) : '',
            })));
        } else {
            setLines([{
                ...emptyLine(),
                article_ref: row.article_ref || '',
                description: row.designation || '',
                unit: row.unit || '',
                quantity: row.quantity != null ? String(row.quantity) : '1',
                unit_price: row.unit_price != null ? String(row.unit_price) : '',
            }]);
        }
        setEditingId(row.id);
        setError('');
        setFormOpen(true);
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Supprimer le bon « ${row.reference} » ?`)) return;
        try {
            await api.delete(`/purchase-orders/${row.id}`);
            if (editingId === row.id) resetForm();
            else load();
        } catch {
            setError('Impossible de supprimer ce bon d\'achat');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const validLines = lines.filter((l) => l.description?.trim());
        if (!validLines.length) {
            setError('Ajoutez au moins un article avec une désignation');
            return;
        }

        setSaving(true);
        const payload = {
            supplier_id: form.supplier_id,
            order_date: form.order_date || new Date().toISOString().slice(0, 10),
            city: form.city || null,
            client_livre: form.client_livre || null,
            reglement: form.reglement || null,
            echeance: form.echeance || null,
            bc_number: form.bc_number || null,
            chauffeur: form.chauffeur || null,
            matricule: form.matricule || null,
            status: 'valide',
            items: validLines.map((l) => ({
                product_id: l.product_id || null,
                article_ref: l.article_ref || null,
                description: l.description,
                unit: l.unit || null,
                quantity: parseFloat(String(l.quantity).replace(',', '.')) || 1,
                unit_price: parseFloat(String(l.unit_price).replace(',', '.')) || 0,
            })),
        };

        try {
            if (editingId) {
                await api.put(`/purchase-orders/${editingId}`, payload);
            } else {
                await api.post('/purchase-orders', payload);
            }
            resetForm();
        } catch (err) {
            setError(err.response?.data?.message || 'Erreur lors de la validation');
        } finally {
            setSaving(false);
        }
    };

    const currentRef = editingId
        ? rows.find((r) => r.id === editingId)?.reference ?? meta.next_ref
        : (meta.next_refs?.[String(form.order_date || '').slice(0, 4)] ?? meta.next_ref);

    return (
        <div className="flex flex-col flex-1 min-h-0 min-w-0 h-full overflow-hidden gap-3 sm:gap-4">
            <ViewModal row={viewRow} onClose={() => setViewRow(null)} />

            {formOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-sm" onClick={closeFormPanel}>
                    <div
                        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-[min(98vw,1600px)] h-[min(96dvh,920px)] max-h-[96dvh] overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-brand-navy via-blue-800 to-blue-900 shrink-0">
                            <h3 className="text-white font-bold text-sm uppercase tracking-wide">
                                {editingId ? `Modifier Bon d'Achat ${currentRef}` : 'Nouveau Bon d\'Achat'}
                            </h3>
                            <button type="button" onClick={closeFormPanel} className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
                            <div className="shrink-0 space-y-3 overflow-y-auto overscroll-contain p-4 pb-2 max-h-[38%]">
                                {error && (
                                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm border border-red-100 dark:border-red-800">{error}</div>
                                )}

                                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-2.5">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-10 gap-2 items-end">
                                        <Field label="Date">
                                            <input type="date" required value={form.order_date} onChange={(e) => set('order_date', e.target.value)} className={inputClass} />
                                        </Field>
                                        <Field label="N° B-A">
                                            <input type="text" readOnly value={currentRef} className={readOnlyClass} />
                                        </Field>
                                        <Field label="Nom Fournisseur" className="sm:col-span-2 md:col-span-1 xl:col-span-1">
                                            <select required value={form.supplier_id} onChange={(e) => set('supplier_id', e.target.value)} className={inputClass}>
                                                <option value="">—</option>
                                                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                            </select>
                                        </Field>
                                        <Field label="N° Frns">
                                            <input type="text" value={form.bc_number} onChange={(e) => set('bc_number', e.target.value)} placeholder="N° Frns" className={inputClass} />
                                        </Field>
                                        <Field label="Client Livré">
                                            <select value={form.client_livre} onChange={(e) => set('client_livre', e.target.value)} className={inputClass}>
                                                <option value="">—</option>
                                                {clients.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                                            </select>
                                        </Field>
                                        <Field label="Ville Livraison">
                                            <input type="text" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Ville" className={inputClass} />
                                        </Field>
                                        <Field label="Type Rég">
                                            <select value={form.reglement} onChange={(e) => set('reglement', e.target.value)} className={inputClass}>
                                                {REGLEMENT_OPTIONS.map((v) => <option key={v || 'r'} value={v}>{v || '—'}</option>)}
                                            </select>
                                        </Field>
                                        <Field label="Échéance">
                                            <select value={form.echeance} onChange={(e) => set('echeance', e.target.value)} className={inputClass}>
                                                {ECHEANCE_OPTIONS.map((v) => <option key={v || 'e'} value={v}>{v || '—'}</option>)}
                                            </select>
                                        </Field>
                                        <Field label="Chauffeur">
                                            <input
                                                type="text"
                                                list="bon-achat-chauffeurs"
                                                value={form.chauffeur}
                                                onChange={(e) => onChauffeurChange(e.target.value)}
                                                placeholder="Chauffeur"
                                                className={inputClass}
                                                autoComplete="off"
                                            />
                                            <datalist id="bon-achat-chauffeurs">
                                                {chauffeurs.map((c) => (
                                                    <option key={c.id} value={c.nom} />
                                                ))}
                                            </datalist>
                                        </Field>
                                        <Field label="Matricule">
                                            <input type="text" value={form.matricule} onChange={(e) => set('matricule', e.target.value)} placeholder="Matricule" className={inputClass} />
                                        </Field>
                                    </div>
                                </div>
                            </div>

                            <div className="mx-4 mb-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                                <div className="shrink-0 px-4 py-2 bg-gradient-to-r from-brand-navy via-blue-800 to-blue-900 flex flex-wrap items-center justify-between gap-2">
                                    <h4 className="text-xs font-bold text-white uppercase tracking-wide">Tableau de saisie</h4>
                                    <div className="flex items-center gap-3 text-[11px] font-bold tabular-nums text-white">
                                        <span>QTE total : <span className="text-orange-300">{totalQteBon.toLocaleString('fr-FR', { maximumFractionDigits: 3 })}</span></span>
                                        <span className="text-white/40">|</span>
                                        <span>HT : <span className="text-orange-300">{formatMontantDisplay(bonAmounts.ht)}</span></span>
                                        <span className="text-white/40">|</span>
                                        <span>TVA : <span className="text-orange-300">{formatMontantDisplay(bonAmounts.tva)}</span></span>
                                        <span className="text-white/40">|</span>
                                        <span>TTC : <span className="text-orange-300">{formatMontantDisplay(bonAmounts.ttc)}</span></span>
                                    </div>
                                </div>
                                <div ref={linesScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y">
                                    <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                                        {lines.map((line, idx) => (
                                            <div key={line.key} data-line-key={line.key} className="p-2.5 space-y-2">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    <span className="w-4 shrink-0 text-[11px] font-bold text-slate-400 tabular-nums">{idx + 1}</span>
                                                    <select value={line.product_id} onChange={(e) => handleSelectProduct(line.key, e.target.value)} className={`${lineInputMobile.replace('w-full ', '')} w-[4.75rem] shrink-0`} title="Liste des références">
                                                        <option value="">Réf</option>
                                                        {products.map((p) => (
                                                            <option key={p.id} value={p.id}>{p.article_id || p.reference || p.name}</option>
                                                        ))}
                                                    </select>
                                                    <input type="text" value={line.description} onChange={(e) => updateLine(line.key, { description: e.target.value })} placeholder="Désignation" className={`${lineDescMobile} min-w-0 flex-1`} />
                                                    {idx === lines.length - 1 && (
                                                        <button type="button" title="Ajouter article" onClick={addLine} className="shrink-0 p-2 rounded-md text-brand-navy dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                                                            <Plus className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    <button type="button" title="Supprimer la ligne" onClick={() => removeLine(line.key)} className="shrink-0 p-2 rounded-md text-red-500 bg-red-50 dark:bg-red-900/20">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-[64px_1fr_1fr_1fr] gap-1.5">
                                                    <label className="min-w-0">
                                                        <span className="block mb-0.5 text-[9px] font-bold uppercase text-slate-400 text-center">U</span>
                                                        <select value={line.unit} onChange={(e) => updateLine(line.key, { unit: e.target.value })} className={lineInputMobile}>
                                                            {UNIT_OPTIONS.map((v) => <option key={v || 'u'} value={v}>{v || '—'}</option>)}
                                                        </select>
                                                    </label>
                                                    <label className="min-w-0">
                                                        <span className="block mb-0.5 text-[9px] font-bold uppercase text-slate-400 text-center">Qté</span>
                                                        <input type="number" inputMode="decimal" step="0.001" min="0" value={line.quantity} onChange={(e) => updateLine(line.key, { quantity: e.target.value })} className={lineInputMobile} />
                                                    </label>
                                                    <label className="min-w-0">
                                                        <span className="block mb-0.5 text-[9px] font-bold uppercase text-slate-400 text-center">P/U</span>
                                                        <input type="number" inputMode="decimal" step="0.01" min="0" value={line.unit_price} onChange={(e) => updateLine(line.key, { unit_price: e.target.value })} placeholder="0.00" className={lineInputMobile} />
                                                    </label>
                                                    <label className="min-w-0">
                                                        <span className="block mb-0.5 text-[9px] font-bold uppercase text-slate-400 text-center">Total</span>
                                                        <input type="text" readOnly value={lineSubtotal(line)} className={lineReadOnlyMobile} />
                                                    </label>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="hidden min-w-0 overflow-x-auto md:block">
                                        <table className="w-full text-sm min-w-[780px]">
                                            <thead className="sticky top-0 z-10">
                                                <tr className="bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700">
                                                    {['Réf', 'Désignation', 'U', 'Qté', 'P/U', 'Total', ''].map((h) => (
                                                        <th key={h || 'act'} className="px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">{h}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                {lines.map((line) => (
                                                    <tr key={line.key} data-line-key={line.key} className="hover:bg-orange-50/30 dark:hover:bg-slate-800/30">
                                                        <td className="px-1.5 py-1.5 w-[72px]">
                                                            <select value={line.product_id} onChange={(e) => handleSelectProduct(line.key, e.target.value)} className={tableInput} title="Liste des références">
                                                                <option value="">Réf</option>
                                                                {products.map((p) => (
                                                                    <option key={p.id} value={p.id}>{p.article_id || p.reference || p.name}</option>
                                                                ))}
                                                            </select>
                                                        </td>
                                                        <td className="px-1.5 py-1.5 min-w-[220px]">
                                                            <input type="text" value={line.description} onChange={(e) => updateLine(line.key, { description: e.target.value })} placeholder="Désignation" className={`${tableInput} min-w-0 flex-1 text-left`} />
                                                        </td>
                                                        <td className="px-2 py-1.5 w-[72px]">
                                                            <select value={line.unit} onChange={(e) => updateLine(line.key, { unit: e.target.value })} className={tableInput}>
                                                                {UNIT_OPTIONS.map((v) => <option key={v || 'u'} value={v}>{v || '—'}</option>)}
                                                            </select>
                                                        </td>
                                                        <td className="px-2 py-1.5 w-[80px]">
                                                            <input type="number" step="0.001" min="0" value={line.quantity} onChange={(e) => updateLine(line.key, { quantity: e.target.value })} className={tableInput} />
                                                        </td>
                                                        <td className="px-2 py-1.5 w-[95px]">
                                                            <input type="number" step="0.01" min="0" value={line.unit_price} onChange={(e) => updateLine(line.key, { unit_price: e.target.value })} placeholder="0.00" className={tableInput} />
                                                        </td>
                                                        <td className="px-2 py-1.5 w-[95px]">
                                                            <input type="text" readOnly value={lineSubtotal(line)} className={readOnlyClass} />
                                                        </td>
                                                        <td className="px-2 py-1.5 w-[76px] text-center">
                                                            <div className="flex items-center justify-end gap-1">
                                                                {line.key === lines[lines.length - 1]?.key && (
                                                                    <button type="button" title="Ajouter article" onClick={addLine} className="shrink-0 p-1.5 rounded-md text-brand-navy dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/40">
                                                                        <Plus className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                                <button type="button" title="Supprimer la ligne" onClick={() => removeLine(line.key)} className="shrink-0 p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                <div className="shrink-0 px-3 py-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3 bg-slate-50/95 dark:bg-slate-800/90 text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                                    <span>QTE total : <span className="text-brand-navy dark:text-orange-400">{totalQteBon.toLocaleString('fr-FR', { maximumFractionDigits: 3 })}</span></span>
                                    <span className="text-slate-300 dark:text-slate-600">|</span>
                                    <span>HT : <span className="text-brand-navy dark:text-orange-400">{formatMontantDisplay(bonAmounts.ht)}</span></span>
                                    <span className="text-slate-300 dark:text-slate-600">|</span>
                                    <span>TVA : <span className="text-brand-navy dark:text-orange-400">{formatMontantDisplay(bonAmounts.tva)}</span></span>
                                    <span className="text-slate-300 dark:text-slate-600">|</span>
                                    <span>TTC : <span className="text-brand-navy dark:text-orange-400">{formatMontantDisplay(bonAmounts.ttc)}</span></span>
                                </div>
                            </div>

                            <div className="shrink-0 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 px-4 py-3">
                                <button type="button" onClick={closeFormPanel} className="btn-secondary text-xs px-4">
                                    <XCircle className="w-3.5 h-3.5" /> Fermer
                                </button>
                                <button type="submit" disabled={saving} className="btn-primary text-xs px-4">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> {saving ? 'Validation...' : 'Valider'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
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
                title="Tableau des Bon D'achats"
                count={filteredRows.length}
                footer={(
                    <PaginationBar
                        page={safePage}
                        lastPage={lastPage}
                        total={filteredRows.length}
                        perPage={PER_PAGE}
                        onPage={setPage}
                        label="bons"
                    />
                )}
                tone="orange"
                visibility={visibility}
                actions={(
                    <>
                        <button type="button" onClick={handleNewBon} className={toolbarBtnPrimary}>
                            <Plus className="w-4 h-4" /> Nouveau
                        </button>
                        <button type="button" onClick={handleClose} className={toolbarBtnSecondary}>
                            <XCircle className="w-4 h-4" /> Fermer
                        </button>
                    </>
                )}
                filters={(
                    <>
                        <ExercicePills
                            value={tableFilters.exercice}
                            onChange={(exercice) => setTableFilters((f) => ({
                                ...f,
                                exercice,
                                month: f.month?.startsWith(`${exercice}-`) ? f.month : '',
                            }))}
                        />
                        <input
                            type="month"
                            min={`${tableFilters.exercice}-01`}
                            max={`${tableFilters.exercice}-12`}
                            value={tableFilters.month}
                            onChange={(e) => setTableFilters((f) => ({ ...f, month: e.target.value }))}
                            className={`${tableFilterClass} w-28`}
                            title="Mois"
                        />
                        <select
                            value={tableFilters.supplier_id}
                            onChange={(e) => setTableFilters((f) => ({ ...f, supplier_id: e.target.value }))}
                            className={`${tableFilterClass} w-40`}
                        >
                            <option value="" className="text-slate-900">Tous les fournisseurs</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id} className="text-slate-900">{s.name}</option>
                            ))}
                        </select>
                        <select
                            value={tableFilters.client_id}
                            onChange={(e) => setTableFilters((f) => ({ ...f, client_id: e.target.value }))}
                            className={`${tableFilterClass} w-36`}
                        >
                            <option value="" className="text-slate-900">Tous les clients</option>
                            {clients.map((c) => (
                                <option key={c.id} value={c.id} className="text-slate-900">{c.name}</option>
                            ))}
                        </select>
                    </>
                )}
                kpis={(
                    <>
                        <TableKpiChip
                            label="Total Qté"
                            value={totalQteBons.toLocaleString('fr-FR', { maximumFractionDigits: 3 })}
                            icon={Package}
                            tone="emerald"
                        />
                        <TableKpiChip
                            label="Total TTC"
                            value={formatMontantDisplay(totalMontantBons)}
                            icon={Wallet}
                            tone="amber"
                        />
                        <TableKpiChip
                            label="Total HT"
                            value={formatMontantDisplay(amountsFromTtc(totalMontantBons).ht)}
                            icon={Wallet}
                            tone="sky"
                        />
                        <TableKpiChip
                            label="TVA"
                            value={formatMontantDisplay(amountsFromTtc(totalMontantBons).tva)}
                            icon={Wallet}
                            tone="white"
                        />
                        <TableKpiChip
                            label="Reliquat"
                            value={formatMontantDisplay(reliquat)}
                            icon={Scale}
                            tone={reliquat > 0 ? 'emerald' : (reliquat < 0 ? 'rose' : 'white')}
                        />
                    </>
                )}
            >
                <div className="lg:hidden flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    <MobileCardList
                        loading={loading}
                        empty={hasTableFilters ? 'Aucun bon ne correspond aux filtres' : 'Aucun bon d\'achat enregistré'}
                    >
                        {pagedRows.map((row) => (
                            <MobileRecordCard
                                key={row.id}
                                title={row.reference}
                                subtitle={row.fournisseur || '—'}
                                badge={<span className="text-xs font-medium text-slate-500">{row.order_date}</span>}
                                onOpen={() => setViewRow(row)}
                                fields={[
                                    { label: 'Client livré', value: row.client_livre || '—', full: true },
                                    { label: 'HT', value: formatMontantDisplay(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).ht), className: 'font-bold text-slate-700 dark:text-slate-200' },
                                    { label: 'TVA', value: formatMontantDisplay(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).tva), className: 'font-bold text-slate-700 dark:text-slate-200' },
                                    { label: 'TTC', value: formatMontantDisplay(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).ttc), className: 'font-bold text-brand-navy dark:text-orange-400' },
                                    {
                                        label: 'Solde',
                                        value: formatMontantDisplay(row.solde ?? 0),
                                        className: `font-bold ${Number(row.solde) <= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`,
                                    },
                                    {
                                        label: 'Reliquat',
                                        value: formatMontantDisplay(row.reliquat ?? 0),
                                        className: `font-bold ${Number(row.reliquat) > 0 ? 'text-sky-700 dark:text-sky-300' : 'text-slate-500'}`,
                                    },
                                    { label: 'Qté', value: orderTotalQuantity(row).toLocaleString('fr-FR', { maximumFractionDigits: 3 }) },
                                    { label: 'N° Frns · Échéance', value: [row.bc_number, row.echeance].filter(Boolean).join(' · ') || '—' },
                                ]}
                                actions={[
                                    { label: 'Voir', icon: Eye, color: 'blue', onClick: () => setViewRow(row) },
                                    ...(visibility.canSaisir ? [{ label: 'Modifier', icon: Pencil, color: 'amber', onClick: () => fillForm(row) }] : []),
                                    ...(visibility.canImprimer ? [{ label: 'Imprimer', icon: Printer, color: 'slate', onClick: () => openPrintable(row) }] : []),
                                    ...(visibility.canSupprimer ? [{ label: 'Supprimer', icon: Trash2, color: 'red', onClick: () => handleDelete(row) }] : []),
                                ]}
                            />
                        ))}
                    </MobileCardList>
                </div>
                <div className="hidden lg:block flex-1 min-h-0 min-w-0 overflow-x-auto overflow-y-auto overscroll-contain">
                    <table className="w-full text-sm min-w-[1200px]">
                        <thead className="sticky top-0 z-10">
                            <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                                {['Date', 'N° B-A', 'Fournisseur', 'N° Frns', 'Client Livré', 'Ville', 'Qté totale', 'HT', 'TVA', 'TTC', 'Solde', 'Reliquat', 'Échéance', 'Actions'].map((h) => (
                                    <th key={h} className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap text-center">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(3)].map((_, i) => (
                                    <tr key={i}>{[...Array(14)].map((__, j) => (
                                        <td key={j} className="px-4 py-3 text-center"><div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[80px]" /></td>
                                    ))}</tr>
                                ))
                            ) : filteredRows.length ? (
                                pagedRows.map((row) => (
                                    <tr
                                        key={row.id}
                                        className="hover:bg-orange-50/40 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                                        onDoubleClick={() => setViewRow(row)}
                                        title="Double-clic pour afficher"
                                    >
                                        <td className="px-4 py-2.5 text-center text-slate-600 dark:text-slate-300">{row.order_date}</td>
                                        <td className="px-4 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-orange-400">{row.reference}</td>
                                        <td className="px-4 py-2.5 text-center font-medium text-slate-800 dark:text-white">{row.fournisseur || '—'}</td>
                                        <td className="px-4 py-2.5 text-center font-mono text-xs text-slate-600 dark:text-slate-300">{row.bc_number || '—'}</td>
                                        <td className="px-4 py-2.5 text-center text-slate-600 dark:text-slate-300">{row.client_livre || '—'}</td>
                                        <td className="px-4 py-2.5 text-center text-slate-600 dark:text-slate-300">{row.city || '—'}</td>
                                        <td className="px-4 py-2.5 text-center font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                                            {orderTotalQuantity(row).toLocaleString('fr-FR', { maximumFractionDigits: 3 })}
                                        </td>
                                        <td className="px-4 py-2.5 text-center font-semibold tabular-nums text-slate-700 dark:text-slate-200">{formatMontantDisplay(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).ht)}</td>
                                        <td className="px-4 py-2.5 text-center font-semibold tabular-nums text-slate-700 dark:text-slate-200">{formatMontantDisplay(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).tva)}</td>
                                        <td className="px-4 py-2.5 text-center font-semibold tabular-nums text-brand-navy dark:text-orange-400">{formatMontantDisplay(amountsFromTtc(row.total_ttc ?? row.subtotal ?? row.montant).ttc)}</td>
                                        <td className={`px-4 py-2.5 text-center font-semibold tabular-nums ${Number(row.solde) <= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                                            {formatMontantDisplay(row.solde ?? 0)}
                                        </td>
                                        <td className={`px-4 py-2.5 text-center font-semibold tabular-nums ${Number(row.reliquat) > 0 ? 'text-sky-700 dark:text-sky-300' : 'text-slate-500 dark:text-slate-400'}`}>
                                            {formatMontantDisplay(row.reliquat ?? 0)}
                                        </td>
                                        <td className="px-4 py-2.5 text-center">
                                            <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                                {row.echeance || '—'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5" onDoubleClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-center gap-0.5">
                                                <ActionBtn title="Voir" icon={Eye} color="blue" onClick={() => setViewRow(row)} />
                                                {visibility.canSaisir && <ActionBtn title="Modifier" icon={Pencil} color="amber" onClick={() => fillForm(row)} />}
                                                {visibility.canSupprimer && <ActionBtn title="Supprimer" icon={Trash2} color="red" onClick={() => handleDelete(row)} />}
                                                {visibility.canImprimer && (
                                                    <>
                                                        <ActionBtn title="Imprimer" icon={Printer} color="slate" onClick={() => openPrintable(row)} />
                                                        <ActionBtn title="PDF" icon={FileText} color="orange" onClick={() => openPrintable(row)} />
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={14} className="px-4 py-12 text-center text-slate-400">{hasTableFilters ? 'Aucun bon ne correspond aux filtres' : 'Aucun bon d&apos;achat enregistré'}</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </TableChrome>
        </div>
    );
}
