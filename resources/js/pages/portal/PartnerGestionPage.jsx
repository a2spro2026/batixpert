import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, Banknote, CalendarDays, Check, ClipboardList, Eye, FileText, Hash, Minus, Package, Pencil, Plus, Printer, Search, ShoppingCart, Trash2, Warehouse, Truck, User, X } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { openPrintPreview } from '../../lib/printDocument';
import { partnerCan } from '../../config/partnerMenu';

const FLOWS = {
    achats: { icon: Truck, tiers: 'Fournisseur', bon: 'N° BA', doc: "Bon d'achat", one: 'achat', many: 'achats', etat: 'État achats', reglements: 'Règlements achats', balance: 'Balance achats' },
    ventes: { icon: ShoppingCart, tiers: 'Client', bon: 'N° BV', doc: 'Bon de vente', one: 'vente', many: 'ventes', etat: 'État ventes', reglements: 'Règlements ventes', balance: 'Balance ventes' },
};

const MODES = [['especes', 'Esp'], ['cheque', 'Chq'], ['effet', 'Eff'], ['virement', 'Vir'], ['versement', 'Vers']];
const BANK_MODES = ['cheque', 'effet', 'virement'];
const NO_BANK = { numero_piece: '', banque: '', tire: '', date_echeance: '' };

const card = 'rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-slate-900';
const inputClass = 'w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base text-slate-900 outline-none focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/25 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:[color-scheme:dark] sm:text-sm';
const readOnlyClass = 'w-full rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 text-base font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 sm:text-sm';
const disabledClass = 'w-full min-w-0 cursor-not-allowed rounded-lg border border-slate-200 bg-slate-200 px-2.5 py-2 text-base text-slate-400 dark:border-slate-700 dark:bg-slate-700/50 dark:text-slate-500 dark:[color-scheme:dark] sm:text-sm';
const th = 'whitespace-nowrap px-3 py-2.5 text-center text-[11px] font-bold text-slate-700 dark:text-slate-200';
const td = 'whitespace-nowrap px-3 py-2.5 text-center text-slate-800 dark:text-slate-100';

const money = (v) => (Number(v) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(',', '.');
const qty = (v) => (Number(v) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
const parse = (v) => {
    const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
};
const frDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const modeLabel = (m) => MODES.find(([v]) => v === m)?.[1] || m || '';
const sum = (rows, key) => rows.reduce((t, r) => t + (Number(r[key]) || 0), 0);
const errText = (err, fallback) => err.response?.data?.message || fallback;
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function printTable({ title, owner, period, head, body, foot = '', landscape = false, small = false }) {
    const size = small ? 9 : 12;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font-family:Arial,sans-serif;padding:24px;color:#1e293b}h1{color:#1e3a5f;font-size:20px;margin:0;border-bottom:3px solid #f97316;padding-bottom:8px}
p{font-size:12px;color:#475569}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:${small ? '4px 2px' : '6px 8px'};font-size:${size}px;text-align:center}
th{background:#1e3a5f;color:#fff}tfoot td{font-weight:700;background:#f1f5f9}.r{text-align:right}.l{text-align:left}
</style></head><body><h1>${esc(title)}</h1><p>${esc(owner)} · ${esc(period)} · Imprimé le ${frDate(todayIso())}</p>
<table><thead>${head}</thead><tbody>${body}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ''}</table></body></html>`;
    openPrintPreview(html, { title, filename: title.toLowerCase().replace(/\s+/g, '-'), ...(landscape ? { orientation: 'landscape', width: 1400 } : {}) });
}

const headRow = (cols) => `<tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>`;

function useGestion(url, year) {
    const { setRefreshHandler, setRefreshing } = useOutletContext() || {};
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const last = useRef(0);

    const load = useCallback(() => {
        const ticket = ++last.current;
        setLoading(true);
        setError('');
        setRefreshing?.(true);
        api.get(url, { params: year ? { year } : {}, fresh: true })
            .then((r) => {
                if (ticket !== last.current) return;
                setRows(r.data.data ?? []);
                setMeta(r.data.meta ?? {});
            })
            .catch((err) => {
                if (ticket !== last.current) return;
                setRows([]);
                setError(errText(err, 'Impossible de charger les données.'));
            })
            .finally(() => {
                if (ticket !== last.current) return;
                setLoading(false);
                setRefreshing?.(false);
            });
    }, [url, year, setRefreshing]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        setRefreshHandler?.(load);
        return () => {
            setRefreshHandler?.(null);
            setRefreshing?.(false);
        };
    }, [load, setRefreshHandler, setRefreshing]);

    const remove = async (id, label) => {
        if (!window.confirm(`Supprimer ${label} ?`)) return;
        try {
            await api.delete(`${url}/${id}`);
            load();
        } catch (err) {
            setError(errText(err, 'Suppression impossible.'));
        }
    };

    return { rows, meta, loading, error, load, remove };
}

function useRights(perm) {
    const { user } = useAuth();
    return {
        owner: user?.name || '',
        saisir: partnerCan(user, perm, 'saisir'),
        imprimer: partnerCan(user, perm, 'imprimer'),
        supprimer: partnerCan(user, perm, 'supprimer'),
    };
}

function Toolbar({ title, rights, year, setYear, years = [], search, setSearch, onAdd, addLabel = 'Ajouter', onPrint, searchHint, fixedYears, extraSearch, setExtraSearch, extraHint }) {
    const options = year && !years.includes(Number(year)) ? [Number(year), ...years] : years;
    return (
        <div className={`${card} flex shrink-0 flex-wrap items-center gap-2 p-2.5`}>
            <h2 className="mr-auto px-1 text-sm font-bold text-[#1e3a5f] dark:text-white">{title}</h2>
            <div className={`relative order-2 min-w-0 flex-1 sm:order-none sm:flex-none ${extraHint ? 'max-sm:basis-full sm:w-60' : searchHint ? 'sm:w-80' : 'sm:w-52'}`}>
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={searchHint || 'Rechercher'} aria-label="Rechercher" className={`${inputClass} pl-8 sm:py-1.5`} />
            </div>
            {setExtraSearch ? (
                <div className="relative order-2 min-w-0 flex-1 max-sm:basis-full sm:order-none sm:w-44 sm:flex-none">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="search" value={extraSearch} onChange={(e) => setExtraSearch(e.target.value)} placeholder={extraHint} aria-label={extraHint} className={`${inputClass} pl-8 sm:py-1.5`} />
                </div>
            ) : null}
            {setYear ? (
                <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Année" className={`${inputClass} ${fixedYears ? '' : 'order-2'} !w-auto sm:order-none sm:py-1.5`}>
                    {fixedYears ? null : <option value="">Toutes années</option>}
                    {options.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
            ) : null}
            {rights.imprimer && onPrint ? (
                <button type="button" onClick={onPrint} title="Imprimer" aria-label="Imprimer" className="order-3 rounded-lg border border-slate-300 p-2.5 sm:order-none text-[#1e3a5f] hover:bg-slate-100 dark:border-slate-600 dark:text-sky-300 dark:hover:bg-white/10 sm:p-2">
                    <Printer className="h-4 w-4" />
                </button>
            ) : null}
            {rights.saisir && onAdd ? (
                <button type="button" onClick={onAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white shadow hover:bg-orange-400 sm:py-1.5">
                    <Plus className="h-4 w-4 text-white" /> {addLabel}
                </button>
            ) : null}
            <span className="order-1 -my-1 basis-full sm:hidden" />
        </div>
    );
}

function Kpis({ items }) {
    return (
        <div className={`grid shrink-0 gap-2 ${items.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {items.map(([label, value, tone]) => (
                <div key={label} className={`${card} min-w-0 px-2.5 py-2`}>
                    <p className="truncate text-[10px] font-bold tracking-wider text-slate-500 dark:text-slate-300">{label}</p>
                    <p className={`truncate text-sm font-bold tabular-nums sm:text-base ${tone || 'text-[#1e3a5f] dark:text-white'}`} title={value}>{value}</p>
                </div>
            ))}
        </div>
    );
}

function ErrorBox({ children }) {
    if (!children) return null;
    return <div role="alert" className="shrink-0 rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">{children}</div>;
}

function Empty({ children }) {
    return <div className={`${card} px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-300`}>{children}</div>;
}

function RowActions({ rights, onEdit, onDelete }) {
    return (
        <div className="inline-flex items-center gap-0.5">
            {rights.saisir ? (
                <button type="button" onClick={onEdit} title="Modifier" aria-label="Modifier" className="rounded-lg p-2 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-white/10 sm:p-1.5">
                    <Pencil className="h-4 w-4" />
                </button>
            ) : null}
            {rights.supprimer ? (
                <button type="button" onClick={onDelete} title="Supprimer" aria-label="Supprimer" className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-rose-400 dark:hover:bg-white/10 sm:p-1.5">
                    <Trash2 className="h-4 w-4" />
                </button>
            ) : null}
        </div>
    );
}

function Field({ label, children, wide }) {
    return (
        <label className={`block min-w-0 ${wide ? 'col-span-2' : ''}`}>
            <span className="mb-1 block text-[11px] font-bold tracking-wider text-slate-600 dark:text-slate-300">{label}</span>
            {children}
        </label>
    );
}

function AmountInput({ value, onChange, label, signed = false, base = inputClass }) {
    return (
        <input
            type="text"
            inputMode={signed ? 'text' : 'decimal'}
            placeholder="0.00"
            aria-label={label}
            value={value}
            onFocus={(e) => e.target.select()}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => onChange(value === '' ? '' : parse(value).toFixed(2))}
            className={`${base} text-right font-semibold tabular-nums`}
        />
    );
}

function SuggestInput({ id, value, onChange, options = [], label, base = inputClass, placeholder }) {
    return (
        <>
            <input type="text" required maxLength={150} list={id} autoComplete="off" aria-label={label} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={base} />
            <datalist id={id}>{options.map((o) => <option key={o} value={o} />)}</datalist>
        </>
    );
}

function Modal({ title, onClose, onSave, wide, medium, footer, icon: Icon, children }) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const submit = async (e) => {
        e.preventDefault();
        if (saving || !onSave) return;
        setSaving(true);
        setError('');
        try {
            await onSave();
        } catch (err) {
            setError(errText(err, err.userMessage || "Erreur lors de l'enregistrement."));
            setSaving(false);
        }
    };
    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-2 backdrop-blur-sm sm:p-4" onClick={onSave ? undefined : onClose}>
            <form onSubmit={submit} onClick={(e) => e.stopPropagation()} aria-label={title} className={`flex max-h-[calc(100dvh-1rem)] w-full sm:max-h-[calc(100dvh-2rem)] ${wide ? 'max-w-4xl' : medium ? 'max-w-2xl' : 'max-w-lg'} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-700 dark:bg-slate-900`}>
                <div className={`flex shrink-0 items-center justify-between border-b-2 border-orange-500 px-4 ${Icon ? 'bg-gradient-to-r from-[#1e3a5f] via-[#24497a] to-[#1e3a5f] py-3.5' : 'bg-[#1e3a5f] py-3'}`}>
                    <div className="flex min-w-0 items-center gap-3">
                        {Icon ? <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 shadow-md"><Icon className="h-5 w-5 text-white" /></span> : null}
                        <h3 className={`truncate font-bold tracking-wide text-white ${Icon ? 'text-base' : 'text-sm'}`}>{title}</h3>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-lg p-1.5 text-white/80 hover:bg-white/10"><X className="h-5 w-5" /></button>
                </div>
                {error ? <div className={`px-3 pt-3 sm:px-4 ${Icon ? 'bg-slate-100 dark:bg-slate-950/50' : ''}`}><ErrorBox>{error}</ErrorBox></div> : null}
                <div className={`flex-1 space-y-3 overflow-y-auto ${Icon ? 'bg-slate-100 p-2 dark:bg-slate-950/50 sm:p-4' : 'p-3 sm:p-4'}`}>
                    {children}
                </div>
                <div className={`flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-3 py-3 dark:border-slate-700 sm:px-4 ${Icon ? 'bg-white dark:bg-slate-900' : 'bg-slate-50 dark:bg-slate-900'}`}>
                    {footer}
                    <button type="button" onClick={onClose} className={`rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${Icon ? 'px-3 sm:px-5' : 'px-5'}`}>Fermer</button>
                    {onSave ? (
                        <button type="submit" disabled={saving} className={`inline-flex items-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${Icon ? 'bg-gradient-to-r from-orange-500 to-orange-600 px-3.5 shadow-md shadow-orange-500/30 hover:from-orange-400 hover:to-orange-500 sm:px-6' : 'bg-orange-500 px-5 hover:bg-orange-400'}`}>
                            {Icon ? <Check className="h-4 w-4" /> : null}{saving ? '…' : 'Valider'}
                        </button>
                    ) : null}
                </div>
            </form>
        </div>
    );
}

function FormModal({ children, ...props }) {
    return <Modal {...props}><div className="grid grid-cols-2 gap-3">{children}</div></Modal>;
}

function fail(userMessage) {
    throw Object.assign(new Error(userMessage), { userMessage });
}

function useForm() {
    const [form, setForm] = useState(null);
    const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
    return [form, setForm, set];
}

function filterRows(rows, search, keys) {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => keys.some((k) => String(r[k] ?? '').toLowerCase().includes(q)));
}

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const same = (a, b) => {
    const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return !!norm(a) && norm(a) === norm(b);
};
const GREEN = 'text-emerald-600 dark:text-emerald-400';
const ORANGE = 'text-orange-600 dark:text-orange-400';
const NAVY = 'text-[#1e3a5f] dark:text-white';
const labelCls = 'mb-1 block text-[11px] font-bold tracking-wider text-slate-600 dark:text-slate-300';

function AddLine({ label, onClick, small }) {
    return (
        <button type="button" onClick={onClick} title={label} aria-label={label} className={`flex ${small ? 'h-8 w-8' : 'h-9 w-9'} shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow hover:bg-emerald-500`}>
            <Plus className={small ? 'h-4 w-4' : 'h-5 w-5'} />
        </button>
    );
}

function RemoveLine({ label, onClick, disabled, small }) {
    return (
        <button type="button" onClick={onClick} disabled={disabled} title={label} aria-label={label} className={`flex ${small ? 'h-8 w-8' : 'h-9 w-9'} shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-500 disabled:opacity-30`}>
            <Minus className={small ? 'h-4 w-4' : 'h-5 w-5'} />
        </button>
    );
}

const hasBank = (mode) => BANK_MODES.includes(mode);
const bankInfo = (r) => [r.numero_piece ? `N° ${r.numero_piece}` : '', r.banque, r.tire, r.date_echeance ? `Éché ${frDate(r.date_echeance)}` : ''].filter(Boolean);
const patchPay = (r, field, value) => ({ ...r, [field]: value, ...(field === 'mode' && !hasBank(value) ? NO_BANK : {}) });
const payPayload = (r) => ({
    date: r.date, montant: parse(r.montant), mode: r.mode, remarque: r.remarque,
    ...(hasBank(r.mode) ? { numero_piece: r.numero_piece, banque: r.banque, tire: r.tire, date_echeance: r.date_echeance || null } : NO_BANK),
});

const compact = (cls) => cls.replace('px-2.5', 'px-1.5 sm:px-2.5').replace('text-base', 'text-sm');
const payCard = 'rounded-xl border border-l-4 border-slate-200 border-l-emerald-500 bg-white p-2 shadow-sm dark:border-slate-700 dark:border-l-emerald-400 dark:bg-slate-900 sm:p-3.5';

/** Champs d'un règlement sur trois lignes. */
function PayFields({ value, set, suffix = '', actions }) {
    const off = !hasBank(value.mode);
    const on = compact(inputClass);
    const wrap = (label, input, dim) => (
        <label className={`block min-w-0 ${dim ? 'opacity-60' : ''}`}>
            <span className="mb-1 block truncate text-[10px] font-bold tracking-wider text-slate-600 dark:text-slate-300 sm:text-[11px]">{label}</span>
            {input}
        </label>
    );
    const bank = (label, field, type, maxLength) => wrap(label, (
        <input type={type} maxLength={maxLength} autoComplete="off" aria-label={label} disabled={off} value={value[field] || ''} onChange={(e) => set(field)(e.target.value)} className={off ? compact(disabledClass) : on} />
    ), off);
    return (
        <div className="space-y-2">
            <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,0.85fr)_minmax(0,1fr)] items-end gap-1.5 sm:grid-cols-3 sm:gap-3">
                {wrap('Date', <input type="date" required aria-label="Date" value={value.date} onChange={(e) => set('date')(e.target.value)} className={on} />)}
                {wrap('Réf', <input readOnly tabIndex={-1} aria-label="Réf" value={value.reference} className={`${compact(readOnlyClass)} text-center`} />)}
                {wrap('Montant', <AmountInput base={on} label={`Montant${suffix}`} value={value.montant} onChange={set('montant')} />)}
            </div>
            <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)] items-end gap-1.5 sm:grid-cols-3 sm:gap-3">
                {wrap('Ty', (
                    <select aria-label="Ty" value={value.mode} onChange={(e) => set('mode')(e.target.value)} className={on}>
                        {MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                ))}
                {bank('N°', 'numero_piece', 'text', 50)}
                {bank('Bnq', 'banque', 'text', 100)}
            </div>
            <div className={`grid items-end gap-1.5 sm:gap-3 ${actions ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_68px]' : 'grid-cols-2'}`}>
                {bank('Tiré', 'tire', 'text', 150)}
                {bank('Date Éché', 'date_echeance', 'date')}
                {actions ? <div className="flex gap-1 pb-0.5">{actions}</div> : null}
            </div>
        </div>
    );
}

function EntryList({ loading, rows, shown, search, empty, cols, actions, mobile }) {
    if (loading && !rows.length) return <Empty>Chargement…</Empty>;
    if (!shown.length) return <Empty>{search ? 'Aucun résultat.' : empty}</Empty>;
    return (
        <>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto md:hidden">
                {shown.map((r) => (
                    <article key={r.id} className={`${card} p-3`}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono font-bold text-[#1e3a5f] dark:text-sky-300">{r.numero_bon ? `${r.reference} / ${r.numero_bon}` : r.reference}</span>
                            <span className="text-slate-500 dark:text-slate-300">{frDate(r.date)}</span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{r.tiers}</p>
                        {mobile(r)}
                    </article>
                ))}
            </div>
            <div className={`${card} hidden min-h-0 overflow-auto md:block`}>
                <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10">
                        <tr>{cols.map(([c]) => <th key={c} className={th}>{c}</th>)}{actions ? <th className={th}>Actions</th> : null}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                        {shown.map((r) => (
                            <tr key={r.id}>
                                {cols.map(([c, get, n, tone]) => (
                                    <td key={c} className={n ? `whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums ${tone || 'text-slate-800 dark:text-slate-100'}` : `${td} max-w-[240px] truncate`} title={n ? undefined : get(r)}>{get(r)}</td>
                                ))}
                                {actions ? <td className="px-2 py-1.5 text-center">{actions(r)}</td> : null}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

const printRows = (rows, cols) => rows.map((r) => `<tr>${cols.map(([, get, n]) => `<td class="${n ? 'r' : ''}">${esc(get(r))}</td>`).join('')}</tr>`).join('');
const printFoot = (span, values) => `<tr><td colspan="${span}" class="r">Total</td>${values.map((v) => `<td class="r">${money(v)}</td>`).join('')}</tr>`;

const formInput = 'w-full min-w-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-orange-400 dark:focus:bg-slate-800 dark:[color-scheme:dark] sm:text-sm';
const formLabel = 'mb-1 flex items-center gap-1.5 truncate text-[10px] font-bold tracking-wider text-slate-500 dark:text-slate-300 sm:text-[11px]';

function FormField({ label, icon: Icon, children }) {
    return (
        <label className="block min-w-0">
            <span className={formLabel}><Icon className="h-3.5 w-3.5 shrink-0 text-orange-500" />{label}</span>
            {children}
        </label>
    );
}

function FormSection({ title, icon: Icon, extra, children }) {
    return (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2 border-b border-l-4 border-b-slate-200 border-l-orange-500 bg-slate-50 px-3 py-2 dark:border-b-slate-700 dark:bg-slate-800/70">
                <h4 className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1e3a5f] dark:text-slate-100"><Icon className="h-4 w-4 text-orange-500" />{title}</h4>
                {extra ? <span className="rounded-full bg-[#1e3a5f]/10 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#1e3a5f] dark:bg-white/10 dark:text-sky-200">{extra}</span> : null}
            </div>
            <div className="space-y-2.5 p-2 sm:p-3.5">{children}</div>
        </section>
    );
}

const newLine = () => ({ key: uid(), reference: '', designation: '', quantite: '', prix_unitaire: '0.00' });
const lineTotal = (l) => round2(parse(l.quantite) * parse(l.prix_unitaire));

function OrderForm({ flow, url, meta, order, onClose, onSaved }) {
    const products = meta.products || [];
    const [form, setForm] = useState(() => (order
        ? { date: order.date, reference: order.reference, numero_bon: order.numero_bon || '', tiers: order.tiers, items: order.items.map((l) => ({ ...l, key: uid(), quantite: String(l.quantite), prix_unitaire: l.prix_unitaire.toFixed(2) })) }
        : { date: todayIso(), reference: meta.next_reference || '', numero_bon: '', tiers: '', items: [newLine()] }));
    const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
    const setLine = (key, field, value) => setForm((f) => ({
        ...f,
        items: f.items.map((l) => {
            if (l.key !== key) return l;
            const next = { ...l, [field]: value };
            // Réf et désignation d'un produit connu se complètent l'une l'autre.
            if (field === 'reference') {
                const hit = products.find((p) => same(p.reference, value));
                if (hit) next.designation = hit.designation;
            } else if (field === 'designation') {
                const hit = products.find((p) => same(p.designation, value));
                if (hit?.reference) next.reference = hit.reference;
            }
            return next;
        }),
    }));
    const total = form.items.reduce((t, l) => t + lineTotal(l), 0);

    const save = async () => {
        if (form.items.some((l) => parse(l.quantite) <= 0)) fail('Chaque ligne doit avoir une quantité supérieure à 0.');
        if (form.items.some((l) => parse(l.prix_unitaire) < 0)) fail('Prix unitaire invalide.');
        const payload = {
            date: form.date, numero_bon: form.numero_bon, tiers: form.tiers,
            items: form.items.map((l) => ({ reference: l.reference, designation: l.designation, quantite: parse(l.quantite), prix_unitaire: parse(l.prix_unitaire) })),
        };
        if (order) await api.put(`${url}/${order.id}`, payload);
        else await api.post(url, payload);
        onSaved();
    };

    const grid = 'md:grid md:grid-cols-[100px_minmax(0,1fr)_80px_95px_120px_68px] md:items-end md:gap-2';
    const cellLabel = 'mb-0.5 block truncate text-[10px] font-bold tracking-wider text-slate-500 dark:text-slate-300 md:hidden';
    const lineInput = formInput.replace('px-2.5', 'px-1.5 md:px-2.5').replace('text-base', 'text-sm');
    const totalQty = form.items.reduce((t, l) => t + parse(l.quantite), 0);

    return (
        <Modal wide icon={flow.icon} title={order ? `Modifier ${flow.doc} ${order.reference}` : `Ajouter ${flow.one}`} onClose={onClose} onSave={save} footer={(
            <div className="mr-auto min-w-0 rounded-lg bg-[#1e3a5f] px-3 py-1 shadow-inner">
                <p className="text-[9px] font-bold tracking-widest text-slate-300">Total</p>
                <p className="truncate text-base font-bold leading-tight tabular-nums text-orange-300">{money(total)}</p>
            </div>
        )}>
            <FormSection title="Informations" icon={ClipboardList}>
                <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 sm:grid-cols-[150px_200px] sm:gap-3">
                    <FormField label="Réf" icon={Hash}><input readOnly tabIndex={-1} aria-label="Réf" value={form.reference} className="w-full min-w-0 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-2 text-center font-mono text-base font-bold tracking-wider text-orange-700 outline-none dark:border-orange-400/40 dark:bg-orange-500/15 dark:text-orange-300 sm:text-sm" /></FormField>
                    <FormField label="Date" icon={CalendarDays}><input type="date" required aria-label="Date" value={form.date} onChange={(e) => set('date')(e.target.value)} className={formInput} /></FormField>
                </div>
                <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 sm:grid-cols-[minmax(0,1fr)_200px] sm:gap-3">
                    <FormField label={flow.tiers} icon={User}><SuggestInput id="pg-tiers" label={flow.tiers} placeholder={`Nom ${flow.tiers.toLowerCase()}`} base={formInput} value={form.tiers} onChange={set('tiers')} options={meta.tiers} /></FormField>
                    <FormField label={flow.bon} icon={FileText}><input type="text" maxLength={50} placeholder="N°" aria-label={flow.bon} value={form.numero_bon} onChange={(e) => set('numero_bon')(e.target.value)} className={formInput} /></FormField>
                </div>
            </FormSection>

            <datalist id="pg-ref">{products.filter((p) => p.reference).map((p) => <option key={p.reference} value={p.reference}>{p.designation}</option>)}</datalist>
            <datalist id="pg-designation">{products.map((p) => <option key={p.designation} value={p.designation} />)}</datalist>

            <FormSection title={`Articles (${form.items.length})`} icon={Package} extra={`Qté : ${qty(totalQty)}`}>
                <div className={`${grid} hidden rounded-lg bg-[#1e3a5f] py-2`}>
                    {['Réf', 'Désignation', 'Qté', 'P/U', 'Sous-total'].map((h) => <span key={h} className="text-center text-[11px] font-bold tracking-wider text-white">{h}</span>)}
                </div>
                {form.items.map((l, i) => (
                    <div key={l.key} data-line={i + 1} className={`${grid} space-y-1.5 rounded-lg border border-l-4 border-slate-200 border-l-[#1e3a5f] bg-white p-1.5 shadow-sm dark:border-slate-700 dark:border-l-sky-400 dark:bg-slate-800/40 md:space-y-0 md:border-0 md:bg-transparent md:p-0 md:shadow-none md:dark:bg-transparent`}>
                        <div className="grid grid-cols-[84px_minmax(0,1fr)] gap-1.5 md:contents">
                            <label className="min-w-0"><span className={cellLabel}><span className="text-orange-500">{i + 1}.</span> Réf</span>
                                <input type="text" list="pg-ref" maxLength={60} autoComplete="off" placeholder="Réf" aria-label={`Réf ligne ${i + 1}`} value={l.reference} onChange={(e) => setLine(l.key, 'reference', e.target.value)} className={lineInput} />
                            </label>
                            <label className="min-w-0"><span className={cellLabel}>Désignation</span>
                                <input type="text" required list="pg-designation" maxLength={150} autoComplete="off" placeholder="Désignation" aria-label={`Désignation ligne ${i + 1}`} value={l.designation} onChange={(e) => setLine(l.key, 'designation', e.target.value)} className={lineInput} />
                            </label>
                        </div>
                        <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.25fr)_68px] items-end gap-1.5 md:contents">
                            <label className="min-w-0"><span className={cellLabel}>Qté</span>
                                <input type="text" inputMode="decimal" required placeholder="0" aria-label={`Qté ligne ${i + 1}`} value={l.quantite} onChange={(e) => setLine(l.key, 'quantite', e.target.value)} className={`${lineInput} text-right font-semibold tabular-nums`} />
                            </label>
                            <label className="min-w-0"><span className={cellLabel}>P/U</span>
                                <AmountInput base={lineInput} label={`P/U ligne ${i + 1}`} value={l.prix_unitaire} onChange={(v) => setLine(l.key, 'prix_unitaire', v)} />
                            </label>
                            <label className="min-w-0"><span className={cellLabel}>Sous-total</span>
                                <input readOnly tabIndex={-1} aria-label={`Sous-total ligne ${i + 1}`} value={money(lineTotal(l))} className="w-full min-w-0 rounded-lg border border-blue-200 bg-blue-50 px-1.5 py-2 text-right text-sm font-bold tabular-nums text-[#1e3a5f] outline-none dark:border-sky-400/30 dark:bg-sky-500/10 dark:text-sky-200 md:px-2.5" />
                            </label>
                            <div className="flex gap-1 pb-0.5">
                                {i === form.items.length - 1 ? <AddLine small label="Ajouter une ligne" onClick={() => set('items')([...form.items, newLine()])} /> : null}
                                <RemoveLine small label={`Retirer la ligne ${i + 1}`} disabled={form.items.length === 1} onClick={() => set('items')(form.items.filter((x) => x.key !== l.key))} />
                            </div>
                        </div>
                    </div>
                ))}
            </FormSection>
        </Modal>
    );
}

function OrderTotals({ order }) {
    return (
        <div className="grid grid-cols-3 gap-2 text-center">
            {[['Total', order.montant, NAVY], ['Payé', order.paye, GREEN], ['Solde', order.solde, order.solde < 0 ? 'text-red-600 dark:text-red-400' : ORANGE]].map(([l, v, tone]) => (
                <div key={l} className="min-w-0 rounded-lg bg-slate-100 px-2 py-2 dark:bg-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-300">{l}</p>
                    <p className={`truncate text-sm font-bold tabular-nums ${tone}`}>{money(v)}</p>
                </div>
            ))}
        </div>
    );
}

function PaidList({ list, onDelete }) {
    if (!list.length) return <p className="text-sm text-slate-500 dark:text-slate-300">Aucun règlement.</p>;
    return (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-700 dark:border-slate-700">
            {list.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="min-w-0">{[r.reference, frDate(r.date), modeLabel(r.mode), ...bankInfo(r), r.remarque].filter(Boolean).join(' · ')}</span>
                    <span className="flex shrink-0 items-center gap-1">
                        <span className={`text-sm font-bold tabular-nums ${GREEN}`}>{money(r.montant)}</span>
                        {onDelete ? (
                            <button type="button" onClick={() => onDelete(r)} title="Supprimer le règlement" aria-label={`Supprimer ${r.reference}`} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-rose-400 dark:hover:bg-white/10"><Trash2 className="h-4 w-4" /></button>
                        ) : null}
                    </span>
                </li>
            ))}
        </ul>
    );
}

const orderInfo = (flow, o) => [`${flow.tiers} : ${o.tiers}`, o.numero_bon ? `${flow.bon} : ${o.numero_bon}` : '', frDate(o.date)].filter(Boolean).join(' · ');

function OrderDetail({ flow, order, rights, payRights, onClose, onDelete, onDeletePayment, onPay }) {
    const cols = [['Réf', (l) => l.reference || '—'], ['Désignation', (l) => l.designation], ['Qté', (l) => qty(l.quantite), true], ['P/U', (l) => money(l.prix_unitaire), true], ['Sous-total', (l) => money(l.sous_total), true]];
    const onPrint = () => printTable({
        title: `${flow.doc} ${order.reference}`, owner: rights.owner, period: orderInfo(flow, order),
        head: headRow(cols.map(([c]) => c)), body: printRows(order.items, cols),
        foot: [['Total', order.montant], ['Payé', order.paye], ['Solde', order.solde]].map(([l, v]) => `<tr><td colspan="4" class="r">${l}</td><td class="r">${money(v)}</td></tr>`).join(''),
    });
    return (
        <Modal wide title={`${flow.doc} ${order.reference}`} onClose={onClose} footer={(
            <div className="mr-auto flex gap-2">
                {rights.supprimer ? <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-rose-400/40 dark:text-rose-400 dark:hover:bg-rose-500/10"><Trash2 className="h-4 w-4" /> Supprimer</button> : null}
                {rights.imprimer ? <button type="button" onClick={onPrint} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-[#1e3a5f] dark:border-slate-600 dark:text-sky-300"><Printer className="h-4 w-4" /> Imprimer</button> : null}
                {payRights.saisir && order.solde > 0 ? <button type="button" onClick={onPay} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"><Banknote className="h-4 w-4" /> Payer</button> : null}
            </div>
        )}>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{orderInfo(flow, order)}</p>
            <OrderTotals order={order} />
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs sm:text-sm">
                    <thead><tr>{cols.map(([c]) => <th key={c} className="whitespace-nowrap px-2 py-2 text-center text-[10px] text-slate-700 dark:text-slate-200">{c}</th>)}</tr></thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                        {order.items.map((l, i) => (
                            <tr key={i}>{cols.map(([c, get, n]) => <td key={c} className={`px-2 py-2 text-slate-800 dark:text-slate-100 ${n ? 'whitespace-nowrap text-right tabular-nums' : 'text-center'}`}>{get(l)}</td>)}</tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className={labelCls}>Règlements ({order.reglements.length})</p>
            <PaidList list={order.reglements} onDelete={payRights.supprimer ? onDeletePayment : null} />
        </Modal>
    );
}

const nextRef = (ref, offset) => String(ref || '').replace(/\d+$/, (n) => String(Number(n) + offset).padStart(n.length, '0'));

function PayForm({ flow, url, order, firstRef, onClose, onSaved }) {
    const make = () => ({ key: uid(), date: todayIso(), montant: '', mode: 'especes', remarque: '', ...NO_BANK });
    const [lines, setLines] = useState(() => [make()]);
    const total = round2(lines.reduce((t, l) => t + parse(l.montant), 0));
    const left = round2(order.solde - total);
    const setLine = (key, field) => (value) => setLines((list) => list.map((l) => (l.key === key ? patchPay(l, field, value) : l)));

    const save = async () => {
        if (lines.some((l) => parse(l.montant) <= 0)) fail('Chaque règlement doit avoir un montant supérieur à 0.');
        if (left < 0) fail(`Le total dépasse le reste à payer de ${money(-left)}.`);
        await api.post(`${url}/${order.id}/reglements`, { reglements: lines.map(payPayload) });
        onSaved();
    };

    return (
        <Modal medium icon={Banknote} title={`Payer ${flow.doc} ${order.reference}`} onClose={onClose} onSave={save}>
            <p className="px-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{orderInfo(flow, order)}</p>
            <OrderTotals order={{ montant: order.montant, paye: round2(order.paye + total), solde: left }} />
            {order.reglements.length ? <PaidList list={order.reglements} /> : null}
            {lines.map((l, i) => (
                <div key={l.key} data-pay={i + 1} className={payCard}>
                    <PayFields value={{ ...l, reference: nextRef(firstRef, i) }} set={(field) => setLine(l.key, field)} suffix={` règlement ${i + 1}`} actions={(
                        <>
                            {i === lines.length - 1 ? <AddLine small label="Ajouter un règlement" onClick={() => setLines([...lines, make()])} /> : null}
                            <RemoveLine small label={`Retirer le règlement ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines(lines.filter((x) => x.key !== l.key))} />
                        </>
                    )} />
                </div>
            ))}
        </Modal>
    );
}

function OrdersView({ page }) {
    const flow = FLOWS[page.flow];
    const url = `/portal/gestion/${page.flow}/operations`;
    const rights = useRights(page.perm);
    const payRights = useRights(`gestion.${page.flow}.reglements`);
    const [year, setYear] = useState('');
    const [search, setSearch] = useState('');
    const [panel, setPanel] = useState(null);
    const [actionError, setActionError] = useState('');
    const { rows, meta, loading, error, load } = useGestion(url, year);
    const indexed = useMemo(() => rows.map((r) => ({ ...r, text: r.items.map((l) => `${l.reference} ${l.designation}`).join(' ') })), [rows]);
    const shown = useMemo(() => filterRows(indexed, search, ['reference', 'numero_bon', 'tiers', 'text']), [indexed, search]);
    const totals = [sum(shown, 'montant'), sum(shown, 'paye'), sum(shown, 'solde')];
    const current = panel?.id ? rows.find((r) => r.id === panel.id) : null;
    const open = (kind, r) => { setActionError(''); setPanel({ kind, id: r?.id }); };
    const close = () => setPanel(null);
    const saved = () => { close(); load(); };

    const destroy = async (path, label, after) => {
        if (!window.confirm(`Supprimer ${label} ?`)) return;
        try {
            await api.delete(path);
            after?.();
            load();
        } catch (err) {
            close();
            setActionError(errText(err, 'Suppression impossible.'));
        }
    };

    const cols = [['Date', (r) => frDate(r.date)], ['Réf', (r) => r.reference], [flow.bon, (r) => r.numero_bon || '—'], [flow.tiers, (r) => r.tiers], ['Qté', (r) => qty(r.quantite), true], ['Total', (r) => money(r.montant), true], ['Payé', (r) => money(r.paye), true, GREEN], ['Solde', (r) => money(r.solde), true, ORANGE]];
    const onPrint = () => printTable({
        title: flow.etat, owner: rights.owner, period: year ? `Année ${year}` : 'Toutes années',
        head: headRow(cols.map(([c]) => c)), body: printRows(shown, cols), foot: printFoot(5, totals),
    });

    const icon = 'rounded-lg p-2 sm:p-1.5 dark:hover:bg-white/10';
    const actions = (r) => (
        <div className="inline-flex items-center gap-0.5">
            <button type="button" onClick={() => open('view', r)} title="Voir" aria-label="Voir" className={`${icon} text-sky-700 hover:bg-sky-50 dark:text-sky-300`}><Eye className="h-4 w-4" /></button>
            {rights.saisir ? <button type="button" onClick={() => open('edit', r)} title="Modifier" aria-label="Modifier" className={`${icon} text-amber-600 hover:bg-amber-50 dark:text-amber-400`}><Pencil className="h-4 w-4" /></button> : null}
            {payRights.saisir ? <button type="button" onClick={() => open('pay', r)} disabled={r.solde <= 0} title={r.solde <= 0 ? 'Bon soldé' : 'Payer'} aria-label="Payer" className={`${icon} text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-30 dark:text-emerald-400`}><Banknote className="h-4 w-4" /></button> : null}
        </div>
    );

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
            <Toolbar title={flow.etat} rights={rights} year={year} setYear={setYear} years={meta.years} search={search} setSearch={setSearch} onAdd={() => open('add')} addLabel={`Ajouter ${flow.one}`} onPrint={onPrint} />
            <ErrorBox>{error || actionError}</ErrorBox>
            <Kpis items={[[`Total ${flow.many}`, money(totals[0])], ['Total payé', money(totals[1]), GREEN], ['Solde', money(totals[2]), ORANGE]]} />
            <EntryList loading={loading} rows={rows} shown={shown} search={search} cols={cols} actions={actions}
                empty={`Aucun bon pour le moment.${rights.saisir ? ' Touchez « Ajouter » pour commencer.' : ''}`}
                mobile={(r) => (
                    <>
                        <p className="truncate text-xs text-slate-600 dark:text-slate-300">{r.items.map((l) => l.designation).join(', ')}</p>
                        <div className="my-2"><OrderTotals order={r} /></div>
                        <div className="flex justify-end">{actions(r)}</div>
                    </>
                )} />

            {panel?.kind === 'add' || (panel?.kind === 'edit' && current) ? <OrderForm flow={flow} url={url} meta={meta} order={current} onClose={close} onSaved={saved} /> : null}
            {panel?.kind === 'pay' && current ? <PayForm flow={flow} url={url} order={current} firstRef={meta.next_payment} onClose={close} onSaved={saved} /> : null}
            {panel?.kind === 'view' && current ? (
                <OrderDetail flow={flow} order={current} rights={rights} payRights={payRights} onClose={close}
                    onPay={() => open('pay', current)}
                    onDelete={() => destroy(`${url}/${current.id}`, `${flow.doc} ${current.reference}`, close)}
                    onDeletePayment={(r) => destroy(`/portal/gestion/${page.flow}/reglements/${r.id}`, r.reference)} />
            ) : null}
        </div>
    );
}

const plain = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function PaymentsView({ page }) {
    const flow = FLOWS[page.flow];
    const url = `/portal/gestion/${page.flow}/reglements`;
    const rights = useRights(page.perm);
    const [year, setYear] = useState(() => String(new Date().getFullYear()));
    const [search, setSearch] = useState('');
    const [amountSearch, setAmountSearch] = useState('');
    const [form, setForm] = useForm();
    const { rows, meta, loading, error, load, remove } = useGestion(url, year);
    const shown = useMemo(() => {
        const words = plain(search).split(/\s+/).filter(Boolean);
        const q = plain(amountSearch).replace(/\s/g, '');
        if (!words.length && !q) return rows;
        return rows.filter((r) => {
            if (q && ![r.numero_piece, r.reference].some((v) => plain(v).replace(/\s/g, '').includes(q)) && !r.montant.toFixed(2).includes(q.replace(',', '.'))) return false;
            const text = plain([frDate(r.date), r.reference, r.tiers, r.bon, modeLabel(r.mode), r.numero_piece, r.banque, r.tire, frDate(r.date_echeance), r.remarque, r.montant.toFixed(2)].join(' | '));
            return words.every((w) => text.includes(w));
        });
    }, [rows, search, amountSearch]);
    const total = sum(shown, 'montant');
    const hint = rights.saisir ? ` Utilisez l'icône Payer sur un ${flow.doc.toLowerCase()}.` : '';

    const openEdit = (r) => setForm({ ...r, montant: r.montant.toFixed(2), remarque: r.remarque || '' });
    const save = async () => {
        if (parse(form.montant) <= 0) fail('Le montant doit être supérieur à 0.');
        await api.put(`${url}/${form.id}`, payPayload(form));
        setForm(null);
        load();
    };

    const cols = [['Date', (r) => frDate(r.date)], ['Réf', (r) => r.reference], [flow.tiers, (r) => r.tiers], ['Bon', (r) => r.bon || '—'], ['Ty', (r) => modeLabel(r.mode)], ['N°', (r) => r.numero_piece || '—'], ['Bnq', (r) => r.banque || '—'], ['Tiré', (r) => r.tire || '—'], ['Date Éché', (r) => frDate(r.date_echeance) || '—'], ...(rows.some((r) => r.remarque) ? [['Remarque', (r) => r.remarque || '—']] : []), ['Montant', (r) => money(r.montant), true, GREEN]];
    const actions = rights.saisir || rights.supprimer ? (r) => <RowActions rights={rights} onEdit={() => openEdit(r)} onDelete={() => remove(r.id, r.reference)} /> : null;

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
            <Toolbar title={flow.reglements} rights={rights} year={year} setYear={setYear} search={search} setSearch={setSearch}
                fixedYears years={[...new Set([2026, 2027, ...(meta.years || [])])].sort()} searchHint={`${flow.tiers}, bon, bnq…`}
                extraSearch={amountSearch} setExtraSearch={setAmountSearch} extraHint="Mnt / N° rég" />
            <ErrorBox>{error}</ErrorBox>
            <Kpis items={[['Total réglé', money(total), GREEN], ['Règlements', String(shown.length)]]} />
            <EntryList loading={loading} rows={rows} shown={shown} search={search || amountSearch} cols={cols} actions={actions}
                empty={`Aucun règlement en ${year}.${hint}`}
                mobile={(r) => (
                    <>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{[r.bon, modeLabel(r.mode), ...bankInfo(r), r.remarque].filter(Boolean).join(' · ')}</p>
                        <div className="mt-1.5 flex items-center justify-between">
                            <span className={`text-base font-bold tabular-nums ${GREEN}`}>{money(r.montant)}</span>
                            {actions?.(r)}
                        </div>
                    </>
                )} />

            {form ? (
                <Modal medium icon={Banknote} title={`Modifier ${form.reference}`} onClose={() => setForm(null)} onSave={save}>
                    <p className="px-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{[`${flow.tiers} : ${form.tiers}`, form.bon].filter(Boolean).join(' · ')}</p>
                    <div className={payCard}>
                        <PayFields value={form} set={(field) => (v) => setForm((f) => patchPay(f, field, v))} />
                    </div>
                </Modal>
            ) : null}
        </div>
    );
}

function BalanceView({ page }) {
    const flow = FLOWS[page.flow];
    const rights = useRights(page.perm);
    const [year, setYear] = useState('');
    const [search, setSearch] = useState('');
    const { rows, meta, loading, error } = useGestion(`/portal/gestion/${page.flow}/balance`, year);
    const shown = useMemo(() => filterRows(rows, search, ['tiers']), [rows, search]);
    const totals = { total: sum(shown, 'total'), paye: sum(shown, 'paye'), solde: sum(shown, 'solde') };
    const green = 'text-emerald-600 dark:text-emerald-400';
    const orange = 'text-orange-600 dark:text-orange-400';
    const cells = [['Total', 'total', 'text-[#1e3a5f] dark:text-white'], ['Payé', 'paye', green], ['Solde', 'solde', orange]];

    const onPrint = () => {
        const line = (label, r) => `<tr><td class="l">${esc(label)}</td>${cells.map(([, k]) => `<td class="r">${money(r[k])}</td>`).join('')}</tr>`;
        printTable({
            title: flow.balance, owner: rights.owner, period: year ? `Année ${year}` : 'Toutes années',
            head: headRow([flow.tiers, 'Total', 'Payé', 'Solde']),
            body: shown.map((r) => line(r.tiers, r)).join(''),
            foot: line('Total', totals),
        });
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
            <Toolbar title={flow.balance} rights={rights} year={year} setYear={setYear} years={meta.years} search={search} setSearch={setSearch} onPrint={onPrint} />
            <ErrorBox>{error}</ErrorBox>
            <Kpis items={cells.map(([l, k, tone]) => [l, money(totals[k]), tone])} />
            {loading && !rows.length ? <Empty>Chargement…</Empty> : !shown.length ? (
                <Empty>{search ? 'Aucun résultat.' : 'Aucune balance pour le moment.'}</Empty>
            ) : (
                <>
                    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto md:hidden">
                        {shown.map((r) => (
                            <article key={r.tiers} className={`${card} p-3`}>
                                <p className="mb-2 text-sm font-bold text-slate-900 dark:text-white">{r.tiers}</p>
                                <div className="grid grid-cols-3 gap-2 text-center">
                                    {cells.map(([l, k, tone]) => (
                                        <div key={k} className="min-w-0">
                                            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-300">{l}</p>
                                            <p className={`truncate text-xs font-bold tabular-nums ${tone}`}>{money(r[k])}</p>
                                        </div>
                                    ))}
                                </div>
                            </article>
                        ))}
                    </div>
                    <div className={`${card} hidden min-h-0 overflow-auto md:block`}>
                        <table className="w-full text-sm">
                            <thead className="sticky top-0 z-10">
                                <tr><th className={th}>{flow.tiers}</th>{cells.map(([l]) => <th key={l} className={th}>{l}</th>)}</tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                                {shown.map((r) => (
                                    <tr key={r.tiers}>
                                        <td className={`${td} font-semibold`}>{r.tiers}</td>
                                        {cells.map(([, k, tone]) => <td key={k} className={`whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums ${tone}`}>{money(r[k])}</td>)}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}

const STOCK_COLS = [
    ['Achat', 'achat', ArrowDownToLine, 'text-emerald-600 dark:text-emerald-400', 'bg-emerald-50 dark:bg-emerald-500/10'],
    ['Vente', 'vente', ArrowUpFromLine, 'text-rose-600 dark:text-rose-400', 'bg-rose-50 dark:bg-rose-500/10'],
    ['Stock', 'stock', Warehouse, 'text-[#1e3a5f] dark:text-sky-200', 'bg-blue-50 dark:bg-sky-500/10'],
];

function StockView({ page }) {
    const rights = useRights(page.perm);
    const [search, setSearch] = useState('');
    const { rows, loading, error } = useGestion('/portal/gestion/stock', '');
    const shown = useMemo(() => filterRows(rows, search, ['designation']), [rows, search]);
    const totals = Object.fromEntries(STOCK_COLS.map(([, k]) => [k, sum(shown, k)]));
    const tone = (k, v, on) => (k === 'stock' && v < 0 ? 'text-red-600 dark:text-red-400' : on);

    const onPrint = () => {
        const line = (label, r) => `<tr><td class="l">${esc(label)}</td>${STOCK_COLS.map(([, k]) => `<td>${qty(r[k])}</td>`).join('')}</tr>`;
        printTable({
            title: 'Mouvement stock', owner: rights.owner, period: 'Stock = Achat − Vente',
            head: headRow(['Désignation', ...STOCK_COLS.map(([l]) => l)]),
            body: shown.map((r) => line(r.designation, r)).join(''),
            foot: line('Total', totals),
        });
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
            <Toolbar title="Mouvement stock" rights={rights} search={search} setSearch={setSearch} onPrint={onPrint} />
            <ErrorBox>{error}</ErrorBox>
            <div className="grid shrink-0 grid-cols-3 gap-2">
                {STOCK_COLS.map(([label, k, Icon, color, bg]) => (
                    <div key={k} className={`${card} flex min-w-0 items-center gap-3 px-2.5 py-2.5 sm:px-4 sm:py-3`}>
                        <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex ${bg} ${color}`}><Icon className="h-5 w-5" /></span>
                        <div className="min-w-0">
                            <p className="flex items-center gap-1 truncate text-[10px] font-bold tracking-wider text-slate-500 dark:text-slate-300 sm:text-[11px]"><Icon className={`h-3 w-3 shrink-0 sm:hidden ${color}`} />{label}</p>
                            <p className={`truncate text-base font-bold tabular-nums sm:text-xl ${tone(k, totals[k], color)}`}>{qty(totals[k])}</p>
                        </div>
                    </div>
                ))}
            </div>
            {loading && !rows.length ? <Empty>Chargement…</Empty> : !shown.length ? (
                <Empty>{search ? 'Aucun résultat.' : 'Aucun article en stock. Saisissez un achat ou une vente.'}</Empty>
            ) : (
                <div className={`${card} min-h-0 overflow-auto`}>
                    <table className="w-full text-xs sm:text-sm">
                        <thead className="sticky top-0 z-10">
                            <tr>
                                <th className="px-2 py-3 text-center text-[10px] font-bold text-slate-700 dark:text-slate-200 sm:px-4 sm:text-xs">Désignation</th>
                                {STOCK_COLS.map(([label, k, Icon, color]) => (
                                    <th key={k} className={`whitespace-nowrap px-1.5 py-3 text-center text-[10px] font-bold sm:px-4 sm:text-xs ${color}`}>
                                        <span className="inline-flex items-center gap-1.5"><Icon className="hidden h-4 w-4 sm:block" />{label}</span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                            {shown.map((r) => (
                                <tr key={r.id} className="even:bg-slate-50/70 hover:bg-orange-50/60 dark:even:bg-white/[0.02] dark:hover:bg-white/5">
                                    <td className="break-words px-2.5 py-2.5 font-semibold text-slate-900 dark:text-white sm:px-4">
                                        <span className="flex items-center gap-2.5">
                                            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-500 dark:bg-orange-500/10 sm:flex"><Package className="h-4 w-4" /></span>
                                            {r.designation}
                                        </span>
                                    </td>
                                    {STOCK_COLS.map(([, k, , color, bg]) => (
                                        <td key={k} className={`whitespace-nowrap px-1.5 py-2.5 text-center font-semibold tabular-nums sm:px-4 ${tone(k, r[k], color)}`}>
                                            {k === 'stock'
                                                ? <span className={`inline-block min-w-[3rem] rounded-full px-2 py-1 font-bold sm:min-w-[4.5rem] sm:px-3 ${r.stock < 0 ? 'bg-red-100 dark:bg-red-500/15' : bg}`}>{qty(r[k])}</span>
                                                : qty(r[k])}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="sticky bottom-0 bg-[#1e3a5f] font-bold text-white">
                            <tr>
                                <td className="px-2.5 py-2.5 sm:px-4">Total</td>
                                {STOCK_COLS.map(([, k]) => <td key={k} className={`whitespace-nowrap px-1.5 py-2.5 text-center tabular-nums sm:px-4 ${k === 'stock' ? 'text-orange-300' : ''}`}>{qty(totals[k])}</td>)}
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </div>
    );
}

export default function PartnerGestionPage({ page }) {
    if (page.view === 'stock') return <StockView page={page} />;
    if (page.view === 'balance') return <BalanceView page={page} />;
    if (page.view === 'reglements') return <PaymentsView page={page} />;
    return <OrdersView page={page} />;
}
