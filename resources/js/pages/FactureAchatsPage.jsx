import { useCallback, useEffect, useState } from 'react';
import {
    Plus, Eye, EyeOff, Pencil, Trash2, Printer, FileText, X, XCircle, RefreshCw, Receipt, Upload, Image, Package, Minus,
} from 'lucide-react';
import api from '../lib/api';
import { openPrintPreview } from '../lib/printDocument';
import { buildSupplierInvoicePrintHtml } from '../lib/printSupplierInvoice';
import { usePageVisibility, PageVisibilityToggles } from '../components/PageVisibility';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import TableChrome, { TableKpiChip, toolbarBtnPrimary, toolbarBtnGhost } from '../components/TableChrome';
import AccessGate from '../components/AccessGate';

const DEPOT_OPTIONS = [
    { value: 'depot_a', label: 'Ste A. BOUYAHYA' },
    { value: 'depot_b', label: 'Ste Fatari et Associes' },
    { value: 'depot_c', label: 'Ste Aabach Lilbinae' },
];

const emptyLine = () => ({
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    article_reference: '',
    description: '',
    quantity: '1',
    unit_price: '',
});

const emptyForm = {
    supplier_id: '',
    depot: 'depot_a',
    reference: '',
    invoice_date: '',
    payment_mode: '',
    photo: null,
    photo_url: null,
};

function Field({ label, children }) {
    return (
        <div className="min-w-0">
            <label className="field-label field-label-compact">{label}</label>
            {children}
        </div>
    );
}

const inputClass =
    'w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs text-center outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-all';
const lineInput =
    'w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-1.5 py-1 text-[11px] text-center outline-none focus:ring-1 focus:ring-brand-navy/30';

function formatMontant(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatQty(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

function lineTotal(line) {
    const qty = parseFloat(String(line.quantity).replace(',', '.')) || 0;
    const price = parseFloat(String(line.unit_price).replace(',', '.')) || 0;
    return qty * price;
}

function ActionBtn({ title, icon: Icon, color = 'slate', onClick }) {
    const colors = {
        blue: 'hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400',
        amber: 'hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-900/30 dark:hover:text-amber-400',
        red: 'hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400',
        orange: 'hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/30 dark:hover:text-orange-400',
        slate: 'hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200',
    };
    return (
        <button type="button" title={title} onClick={onClick} className={`p-1.5 rounded-lg text-slate-400 transition-colors ${colors[color]}`}>
            <Icon className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
    );
}

function DepotBadge({ label }) {
    const tones = {
        'Ste A. BOUYAHYA': 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
        'Ste Fatari et Associes': 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300',
        'Ste Aabach Lilbinae': 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    };
    const tone = tones[label] || 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
    return (
        <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${tone}`}>
            {label}
        </span>
    );
}

async function openPrintable(row) {
    let invoice = row;
    try {
        const r = await api.get(`/supplier-invoices/${row.id}`, { fresh: true });
        invoice = r.data.data ?? r.data ?? row;
    } catch {
        invoice = row;
    }
    openPrintPreview(buildSupplierInvoicePrintHtml(invoice, false), {
        title: `Facture d'achat ${invoice.reference || row.reference || ''}`,
        filename: `facture-achat-${invoice.reference || row.reference || row.id}`,
    });
}

function ViewModal({ row, onClose }) {
    if (!row) return null;

    const items = row.items || [];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <div
                className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-brand-navy to-blue-800 shrink-0">
                    <div>
                        <p className="text-[10px] text-blue-200 uppercase tracking-wider">Facture d&apos;Achat</p>
                        <h3 className="text-white font-bold">{row.reference}</h3>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto min-h-0 flex-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        {[
                            ['Date Facture', row.invoice_date],
                            ['N° Facture', row.reference],
                            ['Nom Fournisseur', row.fournisseur],
                            ['Destination', row.depot_label],
                            ['Mode Paiement', row.payment_mode],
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
                                        {['Réf', 'Désignation', 'U', 'Qté', 'P/U', 'Total'].map((h) => (
                                            <th key={h} className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {items.length ? items.map((i, idx) => (
                                        <tr key={i.id || idx} className="bg-white dark:bg-slate-900">
                                            <td className="px-3 py-2 text-center font-mono text-xs font-semibold text-brand-navy dark:text-blue-300">{i.article_reference || '—'}</td>
                                            <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">{i.description || '—'}</td>
                                            <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">{i.unit ? String(i.unit).toUpperCase() : '—'}</td>
                                            <td className="px-3 py-2 text-center tabular-nums text-slate-700 dark:text-slate-200">{formatQty(i.quantity)}</td>
                                            <td className="px-3 py-2 text-center tabular-nums font-medium text-slate-800 dark:text-white">{formatMontant(i.unit_price)}</td>
                                            <td className="px-3 py-2 text-center tabular-nums font-semibold text-brand-navy dark:text-orange-400">{formatMontant(i.total)}</td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={6} className="px-3 py-6 text-center text-slate-400">Aucune ligne</td>
                                        </tr>
                                    )}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700">
                                        <td colSpan={5} className="px-3 py-2.5 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Total HT</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-bold text-brand-navy dark:text-orange-400">{formatMontant(row.total_ht)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        {[
                            ['HT', row.total_ht],
                            ['TVA', row.tva],
                            ['TTC', row.total_ttc],
                        ].map(([label, value]) => (
                            <div key={label} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
                                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800 dark:text-white">{formatMontant(value)}</p>
                            </div>
                        ))}
                    </div>

                    {row.photo_url && (
                        <a href={row.photo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-brand-navy dark:text-orange-400 font-semibold hover:underline">
                            <Image className="w-4 h-4" /> Voir la photo
                        </a>
                    )}
                </div>

                <div className="flex gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 shrink-0">
                    <AccessGate action="imprimer">
                        <button type="button" onClick={() => openPrintable(row)} className="btn-primary text-xs flex-1">
                            <Printer className="w-3.5 h-3.5" /> Imprimer
                        </button>
                    </AccessGate>
                    <button type="button" onClick={onClose} className="btn-danger text-xs flex-1">
                        <XCircle className="w-3.5 h-3.5" /> Fermer
                    </button>
                </div>
            </div>
        </div>
    );
}

function PhotoModal({ row, onClose }) {
    if (!row?.photo_url) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-brand-navy to-blue-800">
                    <h3 className="text-white font-bold text-sm">Photo — {row.reference}</h3>
                    <div className="flex items-center gap-1">
                        <a href={row.photo_url} target="_blank" rel="noreferrer" title="Ouvrir dans un onglet" className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
                            <Image className="w-4 h-4" />
                        </a>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"><X className="w-4 h-4" /></button>
                    </div>
                </div>
                <div className="p-3 overflow-auto bg-slate-100 dark:bg-slate-950">
                    <img src={row.photo_url} alt={`Facture ${row.reference}`} className="mx-auto max-h-[75vh] rounded-lg" />
                </div>
            </div>
        </div>
    );
}

function FormModal({ open, form, lines, meta, editingId, saving, error, suppliers, depotLocked = false, onChange, onLineChange, onAddLine, onRemoveLine, onClose, onSubmit }) {
    if (!open) return null;

    const totalHt = lines.reduce((sum, l) => sum + lineTotal(l), 0);
    const tva = totalHt * 0.2;
    const totalTtc = totalHt + tva;
    const depotLabel = DEPOT_OPTIONS.find((d) => d.value === form.depot)?.label || form.depot || '—';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[95vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-brand-navy via-blue-800 to-indigo-900 shrink-0">
                    <h3 className="text-white font-bold text-sm uppercase tracking-wide min-w-0 truncate">
                        {editingId ? `Modifier ${form._ref || ''}` : 'Nouvelle Facture Achat'}
                    </h3>
                    <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-2">
                            <label className="text-[10px] font-semibold uppercase tracking-wider text-white/80 whitespace-nowrap">
                                Destination achats
                            </label>
                            {depotLocked ? (
                                <input
                                    type="text"
                                    readOnly
                                    value={depotLabel}
                                    className="min-w-[180px] max-w-[260px] rounded-lg border border-white/20 bg-white/10 text-white/90 px-2.5 py-1.5 text-xs cursor-not-allowed opacity-80"
                                    title={depotLabel}
                                />
                            ) : (
                                <select
                                    required
                                    value={form.depot}
                                    onChange={(e) => onChange('depot', e.target.value)}
                                    className="min-w-[180px] max-w-[240px] rounded-lg border border-white/25 bg-white/15 text-white px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-white/30"
                                >
                                    {DEPOT_OPTIONS.map((d) => (
                                        <option key={d.value} value={d.value} className="text-slate-900">{d.label}</option>
                                    ))}
                                </select>
                            )}
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"><X className="w-4 h-4" /></button>
                    </div>
                </div>

                <form onSubmit={onSubmit} className="flex flex-col min-h-0 flex-1 overflow-hidden">
                    <div className="p-5 space-y-4 overflow-y-auto flex-1">
                        {error && (
                            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm border border-red-100 dark:border-red-800">{error}</div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                            <div className="lg:col-span-2">
                            <Field label="Date">
                                <input type="date" required value={form.invoice_date} onChange={(e) => onChange('invoice_date', e.target.value)} className={inputClass} />
                            </Field>
                            </div>
                            <div className="lg:col-span-2">
                            <Field label="N° Facture">
                                <input type="text" required value={form.reference} onChange={(e) => onChange('reference', e.target.value)} placeholder="N° facture" className={inputClass} />
                            </Field>
                            </div>
                            <div className="lg:col-span-4">
                            <Field label="Fournisseur">
                                <select required value={form.supplier_id} onChange={(e) => onChange('supplier_id', e.target.value)} className={inputClass}>
                                    <option value="">—</option>
                                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </Field>
                            </div>
                            <div className="lg:col-span-4">
                            <Field label="Mode Paiement">
                                <input type="text" value={form.payment_mode} onChange={(e) => onChange('payment_mode', e.target.value)} placeholder="Espèces, chèque, virement..." className={inputClass} />
                            </Field>
                            </div>
                            <div className="sm:col-span-2 lg:col-span-12">
                                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-brand-navy/40 dark:border-orange-400/40 text-xs font-semibold text-brand-navy dark:text-orange-400 cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors">
                                    <Upload className="w-4 h-4" />
                                    Importer Photo
                                    <input type="file" accept="image/*" className="hidden" onChange={(e) => onChange('photo', e.target.files?.[0] || null)} />
                                </label>
                                <span className="ml-2 text-xs text-slate-500">
                                    {form.photo?.name || (form.photo_url ? 'Photo existante' : 'Aucune photo')}
                                </span>
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Lignes facture</p>
                            </div>
                            <div className="min-w-0 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                                <table className="w-full text-xs min-w-[650px]">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-800/80">
                                            {['Réf Article', 'Désignation', 'Qté', 'P/U', 'Total', ''].map((h) => (
                                                <th key={h || 'x'} className="px-2 py-2 font-bold uppercase text-slate-500">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {lines.map((line) => (
                                            <tr key={line.key}>
                                                <td className="px-2 py-1.5 w-32">
                                                    <input type="text" value={line.article_reference} onChange={(e) => onLineChange(line.key, 'article_reference', e.target.value)} placeholder="Réf Article" className={lineInput} />
                                                </td>
                                                <td className="px-2 py-1.5">
                                                    <input type="text" required value={line.description} onChange={(e) => onLineChange(line.key, 'description', e.target.value)} placeholder="Désignation" className={lineInput} />
                                                </td>
                                                <td className="px-2 py-1.5 w-20">
                                                    <input type="number" step="0.001" min="0.001" required value={line.quantity} onChange={(e) => onLineChange(line.key, 'quantity', e.target.value)} className={lineInput} />
                                                </td>
                                                <td className="px-2 py-1.5 w-24">
                                                    <input type="number" step="0.01" min="0" required value={line.unit_price} onChange={(e) => onLineChange(line.key, 'unit_price', e.target.value)} className={lineInput} />
                                                </td>
                                                <td className="px-2 py-1.5 text-center font-semibold tabular-nums w-24 text-black dark:text-white">{formatMontant(lineTotal(line))}</td>
                                                <td className="px-2 py-1.5 w-[72px]">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            title="Retirer l'article"
                                                            disabled={lines.length <= 1}
                                                            onClick={() => onRemoveLine(line.key)}
                                                            className="p-1 rounded-md border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 disabled:opacity-30"
                                                        >
                                                            <Minus className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title="Ajouter un article"
                                                            onClick={() => onAddLine(line.key)}
                                                            className="p-1 rounded-md border border-orange-200 dark:border-orange-800 text-brand-navy dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/40"
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="flex justify-end gap-4 mt-3 text-sm">
                                <span className="text-black dark:text-white">HT : <strong className="tabular-nums">{formatMontant(totalHt)}</strong></span>
                                <span className="text-black dark:text-white">TVA : <strong className="tabular-nums">{formatMontant(tva)}</strong></span>
                                <span>TTC : <strong className="tabular-nums text-brand-navy dark:text-orange-400">{formatMontant(totalTtc)}</strong></span>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
                        <button type="button" onClick={onClose} className="btn-secondary text-xs px-4">Fermer</button>
                        <button type="submit" disabled={saving} className="btn-primary text-xs px-4">{saving ? '...' : 'Valider'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function FactureAchatsPage({ depotFilter = null, pageTitle = '', pageSubtitle = '' }) {
    const visibility = usePageVisibility({ actions: true, kpi: true, filters: false });
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState({ total_ht: 0, total_ttc: 0, count: 0 });
    const [meta, setMeta] = useState({ next_ref: 'FA-0001', date_raw: '' });
    const [suppliers, setSuppliers] = useState([]);
    const [form, setForm] = useState({ ...emptyForm, depot: depotFilter || 'depot_a' });
    const [lines, setLines] = useState([emptyLine()]);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [viewRow, setViewRow] = useState(null);
    const [photoRow, setPhotoRow] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [stockRows, setStockRows] = useState([]);
    const [stockLoading, setStockLoading] = useState(false);
    const [stockBusyKey, setStockBusyKey] = useState('');
    const [stockForm, setStockForm] = useState({ reference: '', designation: '', quantity: '1' });
    const [stockFormOpen, setStockFormOpen] = useState(false);
    const [stockError, setStockError] = useState('');
    const [showStock, setShowStock] = useState(false);

    const loadMeta = useCallback(() => {
        api.get('/supplier-invoices/meta').then((r) => setMeta(r.data ?? {})).catch(() => {});
    }, []);

    const loadSuppliers = useCallback(() => {
        api.get('/suppliers', { params: { all: 1 } }).then((r) => setSuppliers(r.data.data ?? r.data ?? [])).catch(() => setSuppliers([]));
    }, []);

    const load = useCallback(() => {
        setLoading(true);
        const params = {};
        if (depotFilter) params.depot = depotFilter;
        api.get('/supplier-invoices', { params })
            .then((r) => {
                setRows(r.data.data ?? []);
                setSummary({
                    total_ht: Number(r.data.meta?.total_ht) || 0,
                    total_ttc: Number(r.data.meta?.total_ttc) || 0,
                    count: Number(r.data.meta?.count) || 0,
                });
            })
            .catch(() => {
                setRows([]);
                setSummary({ total_ht: 0, total_ttc: 0, count: 0 });
            })
            .finally(() => setLoading(false));
    }, [depotFilter]);

    useEffect(() => {
        loadMeta();
        loadSuppliers();
        load();
    }, [load, loadMeta, loadSuppliers]);

    const onChange = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    const onLineChange = (key, field, value) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, [field]: value } : l)));
    const onAddLine = (afterKey) => setLines((prev) => {
        const line = emptyLine();
        if (!afterKey) return [...prev, line];
        const idx = prev.findIndex((l) => l.key === afterKey);
        if (idx < 0) return [...prev, line];
        const next = [...prev];
        next.splice(idx + 1, 0, line);
        return next;
    });
    const onRemoveLine = (key) => setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));

    const openNouveau = () => {
        const today = meta.date_raw || new Date().toISOString().slice(0, 10);
        setForm({
            ...emptyForm,
            depot: depotFilter || 'depot_a',
            invoice_date: today,
            reference: '',
        });
        setLines([emptyLine()]);
        setEditingId(null);
        setError('');
        loadMeta();
        setModalOpen(true);
    };

    const fillEditForm = (row) => {
        setForm({
            supplier_id: row.supplier_id || '',
            depot: row.depot || depotFilter || 'depot_a',
            reference: row.reference || '',
            invoice_date: row.invoice_date_raw || '',
            payment_mode: row.payment_mode || '',
            photo: null,
            photo_url: row.photo_url || null,
            _ref: row.reference || '',
        });
        setLines((row.items?.length ? row.items : [{ article_reference: '', description: '', quantity: 1, unit_price: 0 }]).map((i) => ({
            key: `${i.id || Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            article_reference: i.article_reference || '',
            description: i.description || '',
            quantity: String(i.quantity ?? 1),
            unit_price: String(i.unit_price ?? ''),
        })));
        setEditingId(row.id);
        setError('');
        setModalOpen(true);
    };

    const openView = async (row) => {
        try {
            const r = await api.get(`/supplier-invoices/${row.id}`, { fresh: true });
            setViewRow(r.data.data ?? r.data ?? row);
        } catch {
            setViewRow(row);
        }
    };

    const openEdit = async (row) => {
        try {
            const r = await api.get(`/supplier-invoices/${row.id}`, { fresh: true });
            fillEditForm(r.data.data ?? r.data ?? row);
        } catch {
            fillEditForm(row);
        }
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingId(null);
        setError('');
        setForm(emptyForm);
        setLines([emptyLine()]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);
        try {
            const payload = new FormData();
            payload.append('supplier_id', form.supplier_id);
            payload.append('depot', form.depot);
            payload.append('reference', form.reference);
            payload.append('invoice_date', form.invoice_date);
            payload.append('payment_mode', form.payment_mode || '');
            if (form.photo) payload.append('photo', form.photo);
            lines.forEach((line, index) => {
                payload.append(`items[${index}][article_reference]`, line.article_reference || '');
                payload.append(`items[${index}][description]`, line.description);
                payload.append(`items[${index}][quantity]`, parseFloat(String(line.quantity).replace(',', '.')) || 0);
                payload.append(`items[${index}][unit_price]`, parseFloat(String(line.unit_price).replace(',', '.')) || 0);
            });
            if (editingId) {
                payload.append('_method', 'PUT');
                await api.post(`/supplier-invoices/${editingId}`, payload);
            } else {
                await api.post('/supplier-invoices', payload);
            }
            closeModal();
            load();
            loadMeta();
            if (depotFilter) loadStock();
        } catch (err) {
            setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Supprimer la facture ${row.reference} ?`)) return;
        try {
            await api.delete(`/supplier-invoices/${row.id}`);
            if (editingId === row.id) closeModal();
            load();
            if (depotFilter) loadStock();
        } catch {
            setError('Impossible de supprimer cette facture');
        }
    };

    const loadStock = useCallback(async () => {
        if (!depotFilter) {
            setStockRows([]);
            return;
        }
        setStockLoading(true);
        try {
            const response = await api.get('/supplier-invoices/stock', { params: { depot: depotFilter } });
            setStockRows(response.data.data ?? []);
        } catch {
            setStockRows([]);
        } finally {
            setStockLoading(false);
        }
    }, [depotFilter]);

    useEffect(() => {
        if (depotFilter) loadStock();
    }, [depotFilter, loadStock]);

    const patchStockRow = (updated) => {
        if (!updated?.article_key) {
            loadStock();
            return;
        }
        setStockRows((prev) => {
            const idx = prev.findIndex((r) => r.article_key === updated.article_key);
            if (idx < 0) return [...prev, updated];
            const next = [...prev];
            next[idx] = { ...next[idx], ...updated };
            return next;
        });
    };

    const adjustStock = async (stock, { qty_adjust, delta }) => {
        if (!depotFilter) return;
        const key = stock.article_key || `${stock.reference}-${stock.designation}`;
        setStockBusyKey(key);
        setStockError('');
        try {
            const payload = {
                depot: depotFilter,
                reference: stock.reference || '',
                designation: stock.designation || '',
            };
            if (delta !== undefined) payload.delta = delta;
            else payload.qty_adjust = qty_adjust;
            const r = await api.post('/supplier-invoices/stock/adjust', payload);
            if (r.data.data) patchStockRow(r.data.data);
            else loadStock();
        } catch (err) {
            setStockError(err.response?.data?.message || 'Ajustement impossible');
        } finally {
            setStockBusyKey('');
        }
    };

    const addStockArticle = async (e) => {
        e.preventDefault();
        if (!depotFilter) return;
        setStockError('');
        setStockBusyKey('new');
        try {
            const r = await api.post('/supplier-invoices/stock/items', {
                depot: depotFilter,
                reference: stockForm.reference || '',
                designation: stockForm.designation,
                quantity: parseFloat(String(stockForm.quantity).replace(',', '.')) || 0,
            });
            if (r.data.data) patchStockRow(r.data.data);
            else loadStock();
            setStockForm({ reference: '', designation: '', quantity: '1' });
            setStockFormOpen(false);
        } catch (err) {
            setStockError(err.response?.data?.message || 'Ajout impossible');
        } finally {
            setStockBusyKey('');
        }
    };

    const headers = ['Date', 'N° Facture', 'Fournisseur', 'Destination', 'Mode Paiement', 'Photo', 'Total HT', 'TVA', 'Total TTC', 'Actions'];

    const accent = depotFilter === 'depot_b'
        ? 'from-violet-600 via-purple-700 to-indigo-900'
        : depotFilter === 'depot_c'
            ? 'from-emerald-600 via-teal-700 to-slate-900'
            : depotFilter === 'depot_a'
                ? 'from-blue-600 via-brand-navy to-slate-900'
                : 'from-brand-navy via-blue-800 to-indigo-900';

    const chromeTone = depotFilter === 'depot_b'
        ? 'violet'
        : depotFilter === 'depot_c'
            ? 'emerald'
            : 'navy';

    return (
        <div className="flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-3">
            <ViewModal row={viewRow} onClose={() => setViewRow(null)} />
            <PhotoModal row={photoRow} onClose={() => setPhotoRow(null)} />
            <FormModal
                open={modalOpen}
                form={form}
                lines={lines}
                meta={meta}
                editingId={editingId}
                saving={saving}
                error={error}
                suppliers={suppliers}
                depotLocked={Boolean(depotFilter)}
                onChange={onChange}
                onLineChange={onLineChange}
                onAddLine={onAddLine}
                onRemoveLine={onRemoveLine}
                onClose={closeModal}
                onSubmit={handleSubmit}
            />

            <div className="flex items-center justify-end gap-1.5 shrink-0">
                {depotFilter && (
                    <button
                        type="button"
                        onClick={() => {
                            setShowStock((visible) => {
                                const next = !visible;
                                if (next) loadStock();
                                return next;
                            });
                        }}
                        className={`inline-flex items-center justify-center h-9 w-9 rounded-xl border transition-colors ${
                            showStock
                                ? 'bg-brand-navy text-white border-brand-navy shadow-sm shadow-brand-navy/25'
                                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-navy/40 hover:text-brand-navy'
                        }`}
                        title={showStock ? 'Masquer le stock facturation' : 'Afficher le stock facturation'}
                        aria-label={showStock ? 'Masquer le stock facturation' : 'Afficher le stock facturation'}
                        aria-pressed={showStock}
                    >
                        {showStock ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                )}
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

            {stockError && (
                <div className="px-4 py-2.5 rounded-xl text-sm border bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
                    {stockError}
                </div>
            )}

            {!showStock && (
            <TableChrome
                title="Factures d'achat"
                count={rows.length}
                tone={chromeTone}
                visibility={visibility}
                className="flex min-h-0 min-w-0 flex-1 flex-col"
                actions={(
                    <>
                        <button type="button" onClick={openNouveau} className={toolbarBtnPrimary} title="Ajouter une facture">
                            <Plus className="w-4 h-4" /> Ajouter
                        </button>
                        <button type="button" onClick={load} disabled={loading} className={toolbarBtnGhost} title="Actualiser">
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </>
                )}
                kpis={(
                    <>
                        <TableKpiChip label="Nombre" value={String(summary.count)} icon={Receipt} tone="white" />
                        <TableKpiChip label="Total HT" value={formatMontant(summary.total_ht)} icon={Receipt} tone="sky" />
                        <TableKpiChip label="Total TTC" value={formatMontant(summary.total_ttc)} icon={Package} tone="emerald" />
                    </>
                )}
            >
                <div className="lg:hidden flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain touch-pan-y">
                    <MobileCardList loading={loading} empty="Aucune facture enregistrée">
                        {rows.map((row) => (
                            <MobileRecordCard
                                key={row.id}
                                title={row.reference || '—'}
                                subtitle={row.fournisseur || '—'}
                                badge={<span className="text-[11px] font-medium text-slate-500 tabular-nums">{row.invoice_date || '—'}</span>}
                                onOpen={() => openView(row)}
                                metrics={[
                                    { label: 'HT', value: formatMontant(row.total_ht), className: 'text-black dark:text-white' },
                                    { label: 'TVA', value: formatMontant(row.tva), className: 'text-black dark:text-white' },
                                    { label: 'TTC', value: formatMontant(row.total_ttc), className: 'text-brand-navy dark:text-orange-400' },
                                ]}
                                fields={[
                                    { label: 'Destination', value: row.depot_label || '—' },
                                    { label: 'Paiement', value: row.payment_mode || '—' },
                                    { label: 'Photo', value: row.photo_url ? 'Oui' : '—' },
                                ]}
                                actions={[
                                    { label: 'Voir', icon: Eye, color: 'blue', onClick: () => openView(row) },
                                    ...(row.photo_url ? [{ label: 'Photo', icon: Image, color: 'orange', onClick: () => setPhotoRow(row) }] : []),
                                    ...(visibility.canSaisir ? [{ label: 'Modifier', icon: Pencil, color: 'amber', onClick: () => openEdit(row) }] : []),
                                    ...(visibility.canImprimer ? [
                                        { label: 'Imprimer', icon: Printer, color: 'slate', onClick: () => openPrintable(row) },
                                        { label: 'PDF', icon: FileText, color: 'orange', onClick: () => openPrintable(row) },
                                    ] : []),
                                    ...(visibility.canSupprimer ? [{ label: 'Supprimer', icon: Trash2, color: 'red', onClick: () => handleDelete(row) }] : []),
                                ]}
                            />
                        ))}
                    </MobileCardList>
                </div>
                <div className="hidden lg:block min-w-0 overflow-x-auto">
                    <table className="w-full text-sm min-w-[1000px]">
                        <thead>
                            <tr className="bg-gradient-to-r from-slate-100 via-slate-200/90 to-slate-100 dark:from-slate-800 dark:via-slate-700/80 dark:to-slate-800 border-b-2 border-slate-300 dark:border-slate-600">
                                {headers.map((h) => (
                                    <th key={h} className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-300 whitespace-nowrap text-center">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(4)].map((_, i) => (
                                    <tr key={i}>{[...Array(10)].map((__, j) => (
                                        <td key={j} className="px-3 py-3 text-center"><div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[80px]" /></td>
                                    ))}</tr>
                                ))
                            ) : rows.length ? (
                                rows.map((row) => (
                                    <tr key={row.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-300">{row.invoice_date}</td>
                                        <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-orange-400">{row.reference}</td>
                                        <td className="px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white">{row.fournisseur}</td>
                                        <td className="px-3 py-2.5 text-center"><DepotBadge label={row.depot_label} /></td>
                                        <td className="px-3 py-2.5 text-center text-xs text-slate-600 dark:text-slate-300">{row.payment_mode || '—'}</td>
                                        <td className="px-3 py-2.5">
                                            {row.photo_url ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setPhotoRow(row)}
                                                    title="Agrandir la photo"
                                                    className="mx-auto block w-11 h-11 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-brand-navy/40 transition-all"
                                                >
                                                    <img src={row.photo_url} alt={`Facture ${row.reference}`} className="w-full h-full object-cover" loading="lazy" />
                                                </button>
                                            ) : (
                                                <span className="text-slate-300 dark:text-slate-600">—</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-black dark:text-white">{formatMontant(row.total_ht)}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums text-black dark:text-white">{formatMontant(row.tva)}</td>
                                        <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-brand-navy dark:text-orange-400">{formatMontant(row.total_ttc)}</td>
                                        <td className="px-3 py-2.5">
                                            <div className="flex items-center justify-center gap-0.5">
                                                <ActionBtn title="Voir" icon={Eye} color="blue" onClick={() => openView(row)} />
                                                {visibility.canSaisir && <ActionBtn title="Modifier" icon={Pencil} color="amber" onClick={() => openEdit(row)} />}
                                                {visibility.canImprimer && (
                                                    <>
                                                        <ActionBtn title="Imprimer" icon={Printer} color="slate" onClick={() => openPrintable(row)} />
                                                        <ActionBtn title="PDF" icon={FileText} color="orange" onClick={() => openPrintable(row)} />
                                                    </>
                                                )}
                                                {visibility.canSupprimer && <ActionBtn title="Supprimer" icon={Trash2} color="red" onClick={() => handleDelete(row)} />}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={10} className="px-4 py-12 text-center text-slate-400">Aucune facture enregistrée</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </TableChrome>
            )}

            {/* 2. Stock articles (importés des factures + ajustements) */}
            {depotFilter && showStock && (
                <div className="glass-card min-w-0 max-w-full overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60 flex flex-col flex-1 min-h-0">
                    <div className={`px-5 py-3 bg-gradient-to-r ${accent} text-white flex items-center justify-between gap-2`}>
                        <h3 className="text-sm font-bold uppercase tracking-wide flex items-center gap-2">
                            <Package className="w-4 h-4" /> Stock facturation — {pageTitle}
                        </h3>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setStockFormOpen((v) => !v)}
                                className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1.5 text-xs font-bold text-white"
                                title="Ajouter un article"
                            >
                                <Plus className="w-4 h-4" /> Article
                            </button>
                            <button type="button" onClick={loadStock} disabled={stockLoading} className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10" title="Actualiser stock">
                                <RefreshCw className={`w-4 h-4 ${stockLoading ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                    </div>

                    {stockFormOpen && (
                        <form onSubmit={addStockArticle} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_0.7fr_auto] gap-2 p-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40">
                            <input
                                value={stockForm.reference}
                                onChange={(e) => setStockForm((f) => ({ ...f, reference: e.target.value }))}
                                placeholder="Réf."
                                className={inputClass}
                            />
                            <input
                                required
                                value={stockForm.designation}
                                onChange={(e) => setStockForm((f) => ({ ...f, designation: e.target.value }))}
                                placeholder="Désignation"
                                className={inputClass}
                            />
                            <input
                                required
                                value={stockForm.quantity}
                                onChange={(e) => setStockForm((f) => ({ ...f, quantity: e.target.value }))}
                                placeholder="Qté"
                                className={inputClass}
                            />
                            <button type="submit" disabled={stockBusyKey === 'new'} className="btn-primary text-xs justify-center">
                                {stockBusyKey === 'new' ? '…' : 'Ajouter'}
                            </button>
                        </form>
                    )}

                    <div className="min-w-0 min-h-0 flex-1 overflow-x-auto overflow-y-auto">
                        <table className="w-full text-sm min-w-[860px]">
                            <thead className="sticky top-0 z-10">
                                <tr className="bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-200 dark:border-slate-700">
                                    {['Réf', 'Désignation', 'Stock factures', 'Ajustement', 'Vente/mois', 'Stock actuel'].map((heading) => (
                                        <th key={heading} className="px-3 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 text-center">{heading}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {stockLoading ? (
                                    <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">Chargement...</td></tr>
                                ) : stockRows.length ? stockRows.map((stock) => {
                                    const rowKey = stock.article_key || `${stock.reference}-${stock.designation}`;
                                    const busy = stockBusyKey === rowKey;
                                    return (
                                        <tr key={rowKey} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40">
                                            <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-orange-400">{stock.reference || '—'}</td>
                                            <td className="px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white">{stock.designation || '—'}</td>
                                            <td className="px-3 py-2.5 text-center tabular-nums">{formatQty(stock.stock_initial)}</td>
                                            <td className="px-3 py-2.5">
                                                <div className="flex items-center justify-center gap-1">
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => adjustStock(stock, { delta: -1 })}
                                                        className="p-1 rounded-md border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 disabled:opacity-40"
                                                        title="Diminuer"
                                                    >
                                                        <Minus className="w-3.5 h-3.5" />
                                                    </button>
                                                    <input
                                                        type="number"
                                                        step="0.001"
                                                        disabled={busy}
                                                        defaultValue={stock.qty_adjust ?? 0}
                                                        key={`${rowKey}-${stock.qty_adjust}`}
                                                        onBlur={(e) => {
                                                            const next = parseFloat(String(e.target.value).replace(',', '.'));
                                                            if (Number.isNaN(next) || next === Number(stock.qty_adjust)) return;
                                                            adjustStock(stock, { qty_adjust: next });
                                                        }}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') e.currentTarget.blur();
                                                        }}
                                                        className="w-20 rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-center text-xs tabular-nums px-1 py-1 outline-none focus:ring-1 focus:ring-brand-navy/30"
                                                    />
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => adjustStock(stock, { delta: 1 })}
                                                        className="p-1 rounded-md border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 disabled:opacity-40"
                                                        title="Augmenter"
                                                    >
                                                        <Plus className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 text-center tabular-nums text-rose-700 dark:text-rose-400">{formatQty(stock.vente_mois)}</td>
                                            <td className="px-3 py-2.5 text-center tabular-nums font-bold text-orange-500 dark:text-orange-400">{formatQty(stock.stock_actuel)}</td>
                                        </tr>
                                    );
                                }) : (
                                    <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">Aucun produit en stock — ajoutez une facture ou un article</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
