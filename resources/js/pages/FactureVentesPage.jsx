import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Minus, X, RefreshCw, Receipt, Trash2, Package, Pencil, Banknote, Printer } from 'lucide-react';
import api from '../lib/api';
import { openPrintPreview } from '../lib/printDocument';
import { buildClientInvoicePrintHtml } from '../lib/printClientInvoice';
import { PageVisibilityToggles, usePageVisibility } from '../components/PageVisibility';
import MobileRecordCard, { MobileCardList } from '../components/MobileRecordCard';
import TableChrome, { TableKpiChip, tableFilterClass, toolbarBtnPrimary, toolbarBtnGhost } from '../components/TableChrome';

const PAY_METHODS = [
    { value: 'especes', label: 'ESP' },
    { value: 'cheque', label: 'CHQ' },
    { value: 'virement', label: 'VIR' },
    { value: 'carte', label: 'EFF' },
];

const emptyPayForm = {
    amount_basis: 'TTC',
    method: 'especes',
    numero: '',
    banque: '',
    nom_tire: '',
    date_encaiss: '',
};

const DEPOTS = [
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
    remise: '0',
});

const STATUTS = ['rev', 'entr', 'promo', 'autre'];

const emptyForm = {
    depot: '',
    reference: '',
    invoice_date: '',
    client_name: '',
    statut: '',
    invoice_type: 'Facture',
    ice: '',
};

function formatMontant(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatQty(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

function lineSubtotal(line) {
    const qty = parseFloat(String(line.quantity).replace(',', '.')) || 0;
    const price = parseFloat(String(line.unit_price).replace(',', '.')) || 0;
    const remise = parseFloat(String(line.remise).replace(',', '.')) || 0;
    return Math.max(qty * price - remise, 0);
}

function articleKey(reference, description) {
    const ref = String(reference || '').trim().toLowerCase();
    return ref ? `ref:${ref}` : `desc:${String(description || '').trim().toLowerCase()}`;
}

function findStockArticle(rows, reference, description) {
    const ref = String(reference || '').trim().toLowerCase();
    const name = String(description || '').trim().toLowerCase();
    if (ref) {
        const matches = rows.filter((row) => String(row.reference || '').trim().toLowerCase() === ref);
        if (name) {
            return matches.find((row) => String(row.designation || '').trim().toLowerCase() === name) || matches[0] || null;
        }
        return matches[0] || null;
    }
    if (!name) return null;
    const matches = rows.filter((row) => String(row.designation || '').trim().toLowerCase() === name);
    return matches.length === 1 ? matches[0] : null;
}

function qtyMap(lines) {
    const map = {};
    for (const line of lines) {
        const key = articleKey(line.article_reference, line.description);
        if (key === 'ref:' || key === 'desc:') continue;
        map[key] = (map[key] || 0) + lineQty(line);
    }
    return map;
}

function stockIssue(line, catalog, restoredQty, entered) {
    const reference = String(line.article_reference || '').trim();
    const description = String(line.description || '').trim();
    if (!reference && !description) return '';
    const stock = findStockArticle(catalog, reference, description);
    const label = [reference, description].filter(Boolean).join(' ');
    if (!stock) return `Produit introuvable : ${label}`;
    const key = stock.article_key || articleKey(stock.reference, stock.designation);
    const available = (Number(stock.stock_actuel) || 0) + (restoredQty[key] || 0);
    if (available <= 0.0005) return `Produit en rupture : ${label}`;
    if ((entered[key] || 0) - available > 0.0005) return `Produit en rupture : ${label}`;
    return '';
}

function lineQty(line) {
    return parseFloat(String(line.quantity).replace(',', '.')) || 0;
}

const inputClass =
    'w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy';
const headerInputClass =
    'w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-1.5 py-1 text-[11px] outline-none focus:ring-1 focus:ring-brand-navy/30 focus:border-brand-navy';
const lineInput =
    'w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-1.5 py-1 text-[11px] text-center outline-none focus:ring-1 focus:ring-brand-navy/30';

function Field({ label, children }) {
    return (
        <div className="min-w-0">
            <label className="field-label field-label-compact">{label}</label>
            {children}
        </div>
    );
}

function buildInvoicePrintHtml(row, withHeader = true) {
    return buildClientInvoicePrintHtml(row, withHeader);
}

export default function FactureVentesPage() {
    const visibility = usePageVisibility({ actions: true, kpi: true, filters: true });
    const [filters, setFilters] = useState({ mois: '', depot: '' });
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({ date_raw: '', types: ['Facture'], statuts: STATUTS, ices: [] });
    const nextRefSeq = useRef(0);
    const [summary, setSummary] = useState({ count: 0, total_ttc: 0 });
    const [loading, setLoading] = useState(true);
    const [panelOpen, setPanelOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [lines, setLines] = useState([emptyLine()]);
    const linesRef = useRef(lines);
    linesRef.current = lines;
    const [stockRows, setStockRows] = useState([]);
    const [stockCatalog, setStockCatalog] = useState([]);
    const [stockLoading, setStockLoading] = useState(false);
    const [restoredQty, setRestoredQty] = useState({});
    const [committedLines, setCommittedLines] = useState([emptyLine()]);
    const [flashKey, setFlashKey] = useState('');
    const [compteInvoices, setCompteInvoices] = useState([]);
    const [compteInvoicesLoading, setCompteInvoicesLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [payRow, setPayRow] = useState(null);
    const [payForm, setPayForm] = useState(emptyPayForm);
    const [paying, setPaying] = useState(false);
    const [payError, setPayError] = useState('');
    const [printRow, setPrintRow] = useState(null);
    const [articleMenu, setArticleMenu] = useState(null);
    const articleMenuRef = useRef(null);
    const articleInputRef = useRef(null);

    const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
    const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    const setPayField = (key, value) => setPayForm((f) => ({ ...f, [key]: value }));

    const isEsp = payForm.method === 'especes';

    const payAmount = useMemo(() => {
        if (!payRow) return 0;
        const solde = Number(payRow.solde) || Math.max((Number(payRow.total_ttc) || 0) - (Number(payRow.amount_paid) || 0), 0);
        if (payForm.amount_basis === 'HT' || payForm.amount_basis === 'Exonere') {
            return Math.round(Math.min(Number(payRow.total_ht) || 0, solde) * 100) / 100;
        }
        return Math.round(solde * 100) / 100;
    }, [payRow, payForm.amount_basis]);

    const loadMeta = useCallback(() => {
        api.get('/client-invoices/meta')
            .then((r) => setMeta(r.data ?? {}))
            .catch(() => {});
    }, []);

    const load = useCallback(() => {
        setLoading(true);
        const params = {};
        if (filters.mois) params.mois = filters.mois;
        if (filters.depot) params.depot = filters.depot;
        api.get('/client-invoices', { params })
            .then((r) => {
                setRows(r.data.data ?? []);
                setSummary({
                    count: Number(r.data.meta?.count) || 0,
                    total_ttc: Number(r.data.meta?.total_ttc) || 0,
                });
            })
            .catch(() => {
                setRows([]);
                setSummary({ count: 0, total_ttc: 0 });
            })
            .finally(() => setLoading(false));
    }, [filters]);

    useEffect(() => {
        loadMeta();
    }, [loadMeta]);

    useEffect(() => {
        load();
    }, [load]);

    const loadStock = useCallback(async (depot) => {
        if (!depot) {
            setStockRows([]);
            setStockCatalog([]);
            return;
        }
        setStockLoading(true);
        try {
            const r = await api.get('/supplier-invoices/stock', { params: { depot } });
            const catalog = r.data.data ?? [];
            setStockCatalog(catalog);
            setStockRows(catalog.filter((s) => {
                const key = s.article_key || articleKey(s.reference, s.designation);
                const available = (Number(s.stock_actuel) || 0) + (restoredQty[key] || 0);
                return available > 0.0005;
            }));
        } catch {
            setStockRows([]);
            setStockCatalog([]);
        } finally {
            setStockLoading(false);
        }
    }, [restoredQty]);

    const loadCompteInvoices = useCallback(async (depot) => {
        if (!depot) {
            setCompteInvoices([]);
            return;
        }
        setCompteInvoicesLoading(true);
        try {
            const r = await api.get('/client-invoices', { params: { depot } });
            setCompteInvoices(r.data.data ?? []);
        } catch {
            setCompteInvoices([]);
        } finally {
            setCompteInvoicesLoading(false);
        }
    }, []);

    useEffect(() => {
        if (panelOpen && form.depot) {
            loadStock(form.depot);
            loadCompteInvoices(form.depot);
        }
        if (!form.depot) {
            setStockRows([]);
            setCompteInvoices([]);
        }
    }, [panelOpen, form.depot, loadStock, loadCompteInvoices]);

    const openPanel = () => {
        setEditingId(null);
        setForm({
            ...emptyForm,
            invoice_date: meta.date_raw || new Date().toISOString().slice(0, 10),
            invoice_type: 'Facture',
        });
        setLines([emptyLine()]);
        setCommittedLines([emptyLine()]);
        setFlashKey('');
        setError('');
        setStockRows([]);
        setStockCatalog([]);
        setRestoredQty({});
        setCompteInvoices([]);
        setArticleMenu(null);
        setPanelOpen(true);
        loadMeta();
    };

    const openEdit = (row) => {
        setEditingId(row.id);
        setForm({
            depot: row.depot || '',
            reference: row.reference || '',
            invoice_date: row.invoice_date_raw || '',
            client_name: row.client_name === '—' ? '' : (row.client_name || ''),
            statut: row.statut || '',
            invoice_type: row.invoice_type || 'Facture',
            ice: row.ice || '',
        });
        const mapped = (row.items || []).map((item) => ({
            key: `${item.id || Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            article_reference: item.article_reference || '',
            description: item.description || '',
            quantity: String(item.quantity ?? '1'),
            unit_price: String(item.unit_price ?? ''),
            remise: String(item.remise ?? '0'),
        }));
        setLines(mapped.length ? mapped : [emptyLine()]);
        setCommittedLines(mapped.length ? mapped : [emptyLine()]);
        setFlashKey('');
        setRestoredQty(qtyMap(mapped));
        setError('');
        setStockRows([]);
        setStockCatalog([]);
        setCompteInvoices([]);
        setArticleMenu(null);
        setPanelOpen(true);
        loadMeta();
    };

    const closePanel = () => {
        setPanelOpen(false);
        setEditingId(null);
        setError('');
        setForm(emptyForm);
        setLines([emptyLine()]);
        setCommittedLines([emptyLine()]);
        setFlashKey('');
        setStockRows([]);
        setStockCatalog([]);
        setRestoredQty({});
        setCompteInvoices([]);
        setArticleMenu(null);
    };

    const openPay = (row) => {
        if (row.status === 'payee' || (Number(row.solde) || 0) <= 0.009) return;
        setPayRow(row);
        setPayForm({ ...emptyPayForm });
        setPayError('');
        setPrintRow(null);
    };

    const closePay = () => {
        setPayRow(null);
        setPayForm({ ...emptyPayForm });
        setPayError('');
        setPaying(false);
    };

    const handlePaySubmit = async (e) => {
        e.preventDefault();
        if (!payRow || payAmount <= 0) return;
        setPaying(true);
        setPayError('');
        try {
            const payload = {
                invoice_id: payRow.id,
                amount: payAmount,
                payment_date: payRow.invoice_date_raw || new Date().toISOString().slice(0, 10),
                method: payForm.method,
                reference: payRow.reference || null,
                amount_basis: payForm.amount_basis,
            };
            if (!isEsp) {
                payload.numero = payForm.numero || null;
                payload.banque = payForm.banque || null;
                payload.nom_tire = payForm.nom_tire || null;
                payload.date_encaiss = payForm.date_encaiss || null;
            }
            await api.post('/invoice-payments', payload);
            closePay();
            load();
            if (panelOpen && form.depot) loadCompteInvoices(form.depot);
        } catch (err) {
            setPayError(err.response?.data?.message || err.response?.data?.errors?.amount?.[0] || 'Paiement impossible.');
        } finally {
            setPaying(false);
        }
    };

    const handlePrint = (withHeader) => {
        if (!printRow) return;
        const row = printRow;
        setPrintRow(null);
        openPrintPreview(buildInvoicePrintHtml(row, withHeader), {
            title: `Facture ${row.reference || ''}`,
            fileName: `facture-${row.reference || row.id}`,
        });
    };

    const onClientNameChange = (name) => {
        setField('client_name', name);
        const match = (meta.ices || []).find(
            (row) => String(row.name || '').trim().toLowerCase() === String(name || '').trim().toLowerCase(),
        );
        if (match?.ice) setField('ice', match.ice);
    };

    const fillNextReference = async (depot, invoiceDate) => {
        const seq = ++nextRefSeq.current;
        if (editingId || !depot) return;
        try {
            const r = await api.get('/client-invoices/next-reference', {
                params: { depot, date: invoiceDate || undefined },
                fresh: true,
            });
            if (seq !== nextRefSeq.current) return;
            const reference = r.data?.reference || '';
            setForm((f) => (f.depot === depot ? { ...f, reference } : f));
        } catch {
            /* le numéro reste saisissable */
        }
    };

    const onDepotChange = async (depot) => {
        setError('');
        setForm((f) => ({
            ...f,
            depot,
            reference: editingId ? f.reference : '',
        }));
        await fillNextReference(depot, form.invoice_date);
    };

    const onDateChange = async (invoiceDate) => {
        setForm((f) => ({
            ...f,
            invoice_date: invoiceDate,
        }));
        if (editingId || !form.depot) return;
        await fillNextReference(form.depot, invoiceDate);
    };

    const flashStockArticle = (stock) => {
        if (!stock) return;
        setFlashKey(stock.article_key || articleKey(stock.reference, stock.designation));
    };

    const pickStockArticle = (stock) => {
        const prev = linesRef.current;
        const emptyIdx = prev.findIndex((l) => !l.description && !l.article_reference);
        const nextLine = {
            key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            article_reference: stock.reference || '',
            description: stock.designation || '',
            quantity: '1',
            unit_price: '',
            remise: '0',
        };
        const next = emptyIdx >= 0
            ? prev.map((line, idx) => (idx === emptyIdx ? { ...line, ...nextLine, key: line.key } : line))
            : [...prev, nextLine];
        linesRef.current = next;
        setLines(next);
        setCommittedLines(next);
        flashStockArticle(stock);
    };

    const onLineChange = (key, field, value) => {
        setLines((prev) => {
            const next = prev.map((line) => {
                if (line.key !== key) return line;
                const row = { ...line, [field]: value };
                if (field === 'article_reference') {
                    const stock = findStockArticle(stockCatalog, value, '');
                    if (stock) {
                        row.article_reference = stock.reference || value;
                        row.description = stock.designation || '';
                    }
                }
                return row;
            });
            linesRef.current = next;
            return next;
        });
        if (field === 'article_reference') {
            flashStockArticle(findStockArticle(stockCatalog, value, ''));
        }
    };

    const finishLineEntry = (key, field) => {
        if (!form.depot) {
            setError('Choisir un compte');
            return;
        }
        if (stockLoading) return;
        const next = linesRef.current.map((line) => {
            if (line.key !== key) return line;
            const stock = findStockArticle(
                stockCatalog,
                line.article_reference,
                field === 'article_reference' ? '' : line.description,
            );
            if (!stock) return line;
            return {
                ...line,
                article_reference: stock.reference || line.article_reference,
                description: stock.designation || line.description,
            };
        });
        const line = next.find((row) => row.key === key);
        const stock = line
            ? findStockArticle(stockCatalog, line.article_reference, line.description)
            : null;
        linesRef.current = next;
        setLines(next);
        setCommittedLines(next);
        flashStockArticle(stock);
        setError(line ? stockIssue(line, stockCatalog, restoredQty, qtyMap(next)) : '');
    };

    const placeArticleMenu = (lineKey, field, input) => {
        if (!input) return;
        const rect = input.getBoundingClientRect();
        const width = Math.max(rect.width, 240);
        const estimatedHeight = 220;
        const openUp = rect.bottom + estimatedHeight > window.innerHeight - 12 && rect.top > estimatedHeight;
        setArticleMenu({
            lineKey,
            field,
            top: openUp ? Math.max(8, rect.top - estimatedHeight - 4) : rect.bottom + 4,
            left: Math.min(rect.left, window.innerWidth - width - 8),
            width,
        });
    };

    const openArticleMenu = (lineKey, field, input) => {
        if (!form.depot) {
            setError('Choisir un compte');
            setArticleMenu(null);
            return;
        }
        articleInputRef.current = input;
        placeArticleMenu(lineKey, field, input);
    };

    const onRefFocus = (lineKey, event) => {
        openArticleMenu(lineKey, 'article_reference', event.currentTarget);
    };

    const applyStockToLine = (lineKey, stock) => {
        const next = linesRef.current.map((line) => (line.key !== lineKey ? line : {
            ...line,
            article_reference: stock.reference || '',
            description: stock.designation || '',
        }));
        linesRef.current = next;
        setLines(next);
        setCommittedLines(next);
        flashStockArticle(stock);
        setError('');
        setArticleMenu(null);
    };

    const totals = useMemo(() => {
        const ht = lines.reduce((sum, l) => sum + lineSubtotal(l), 0);
        const tva = ht * 0.2;
        return { ht, tva, ttc: ht + tva };
    }, [lines]);

    const enteredQty = useMemo(() => qtyMap(committedLines), [committedLines]);

    const articleMenuOptions = useMemo(() => {
        if (!articleMenu) return [];
        const line = lines.find((row) => row.key === articleMenu.lineKey);
        const query = String(
            articleMenu.field === 'description' ? line?.description : line?.article_reference,
        ).trim().toLowerCase();
        return stockRows.filter((row) => {
            if (!query) return true;
            return String(row.reference || '').toLowerCase().includes(query)
                || String(row.designation || '').toLowerCase().includes(query);
        });
    }, [articleMenu, lines, stockRows]);

    useEffect(() => {
        if (!articleMenu) return undefined;
        const sync = () => placeArticleMenu(articleMenu.lineKey, articleMenu.field, articleInputRef.current);
        const onPointer = (event) => {
            if (articleMenuRef.current?.contains(event.target) || articleInputRef.current?.contains(event.target)) return;
            setArticleMenu(null);
        };
        const onKey = (event) => {
            if (event.key === 'Escape') setArticleMenu(null);
        };
        window.addEventListener('scroll', sync, true);
        window.addEventListener('resize', sync);
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('scroll', sync, true);
            window.removeEventListener('resize', sync);
            document.removeEventListener('mousedown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [articleMenu]);

    useEffect(() => {
        if (!flashKey) return undefined;
        const row = document.querySelector(`[data-stock-key="${CSS.escape(flashKey)}"]`);
        row?.scrollIntoView({ block: 'nearest' });
        const timer = window.setTimeout(() => setFlashKey(''), 1900);
        return () => window.clearTimeout(timer);
    }, [flashKey]);

    useEffect(() => {
        if (!panelOpen || !form.depot || stockLoading) return;
        const current = linesRef.current;
        let changed = false;
        const next = current.map((line) => {
            if (!line.article_reference && !line.description) return line;
            const stock = findStockArticle(
                stockCatalog,
                line.article_reference,
                line.article_reference ? '' : line.description,
            );
            if (!stock) return line;
            const article_reference = stock.reference || line.article_reference;
            const description = line.description || stock.designation || '';
            if (article_reference === line.article_reference && description === line.description) return line;
            changed = true;
            return { ...line, article_reference, description };
        });
        if (changed) {
            linesRef.current = next;
            setLines(next);
            setCommittedLines(next);
            const filled = next.find((line) => line.article_reference || line.description);
            flashStockArticle(filled ? findStockArticle(stockCatalog, filled.article_reference, filled.description) : null);
        }
        setError((prev) => {
            if (!/choisir un compte|introuvable|rupture/i.test(prev)) return prev;
            const issue = next.map((line) => stockIssue(line, stockCatalog, restoredQty, qtyMap(next))).find(Boolean);
            return issue || '';
        });
    }, [panelOpen, form.depot, stockLoading, stockCatalog, restoredQty]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (stockLoading) {
            setError('Chargement du stock…');
            return;
        }
        const entered = qtyMap(lines);
        for (const line of lines) {
            const issue = stockIssue(line, stockCatalog, restoredQty, entered);
            if (issue) {
                setError(issue);
                return;
            }
            if (!findStockArticle(stockCatalog, line.article_reference, line.description)) {
                setError(`Produit introuvable : ${[line.article_reference, line.description].filter(Boolean).join(' ')}`);
                return;
            }
        }
        setSaving(true);
        const payload = {
            depot: form.depot,
            reference: form.reference,
            invoice_date: form.invoice_date,
            client_name: form.client_name,
            statut: form.statut || null,
            invoice_type: form.invoice_type || null,
            ice: form.ice || null,
            items: lines.map((l) => ({
                article_reference: l.article_reference || null,
                description: l.description,
                quantity: parseFloat(String(l.quantity).replace(',', '.')) || 0,
                unit_price: parseFloat(String(l.unit_price).replace(',', '.')) || 0,
                remise: parseFloat(String(l.remise).replace(',', '.')) || 0,
            })),
        };
        try {
            if (editingId) {
                await api.put(`/client-invoices/${editingId}`, payload);
            } else {
                await api.post('/client-invoices', payload);
            }
            closePanel();
            load();
            loadMeta();
        } catch (err) {
            setError(err.response?.data?.errors?.items?.[0] || err.response?.data?.message || 'Impossible d\'enregistrer la facture.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Supprimer la facture ${row.reference} ?`)) return;
        try {
            await api.delete(`/client-invoices/${row.id}`);
            load();
        } catch {
            window.alert('Suppression impossible.');
        }
    };

    const headers = ['Date', 'N° Facture', 'Compte', 'Client', 'Statut', 'Type', 'ICE', 'Total TTC', 'Actions'];

    return (
        <div className="flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-3">
            {!panelOpen && (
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
            )}

            {panelOpen ? (
                <form onSubmit={handleSubmit} className="glass-card p-3 sm:p-4 shadow-card border border-slate-200/60 dark:border-slate-700/60 space-y-3 flex-1 min-h-0 flex flex-col">
                    <div className="flex items-center justify-between gap-2 shrink-0">
                        <h3 className="text-sm font-bold uppercase tracking-wide text-brand-navy dark:text-orange-400 flex items-center gap-2">
                            <Receipt className="w-4 h-4" /> {editingId ? 'Modifier facture vente' : 'Saisie facture vente'}
                        </h3>
                        <button type="button" onClick={closePanel} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {error && (
                        <div className="px-3 py-2 rounded-lg text-sm bg-red-50 text-red-700 border border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800 shrink-0">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-7 gap-1.5 shrink-0">
                        <Field label="Compte">
                            <select required value={form.depot} onChange={(e) => onDepotChange(e.target.value)} className={headerInputClass}>
                                <option value="">Sélectionner…</option>
                                {DEPOTS.map((d) => (
                                    <option key={d.value} value={d.value}>{d.label}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Date">
                            <input required type="date" value={form.invoice_date} onChange={(e) => onDateChange(e.target.value)} className={headerInputClass} />
                        </Field>
                        <Field label="N° Facture">
                            <input required value={form.reference} onChange={(e) => setField('reference', e.target.value)} className={headerInputClass} placeholder="FACT 0146/2026" />
                        </Field>
                        <Field label="Nom client">
                            <input
                                required
                                list="facture-ventes-clients"
                                value={form.client_name}
                                onChange={(e) => onClientNameChange(e.target.value)}
                                className={headerInputClass}
                            />
                            <datalist id="facture-ventes-clients">
                                {(meta.ices || []).map((row) => (
                                    <option key={`${row.name}-${row.ice}`} value={row.name} />
                                ))}
                            </datalist>
                        </Field>
                        <Field label="Statut">
                            <select value={form.statut} onChange={(e) => setField('statut', e.target.value)} className={headerInputClass}>
                                <option value="">Sélectionner…</option>
                                {(meta.statuts || STATUTS).map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="ICE">
                            <input
                                list="facture-ventes-ices"
                                value={form.ice}
                                onChange={(e) => setField('ice', e.target.value)}
                                className={headerInputClass}
                                placeholder="ICE client"
                            />
                            <datalist id="facture-ventes-ices">
                                {(meta.ices || []).map((row) => (
                                    <option key={`ice-${row.name}-${row.ice}`} value={row.ice}>
                                        {row.name}
                                    </option>
                                ))}
                            </datalist>
                        </Field>
                        <Field label="Type">
                            <select value={form.invoice_type} onChange={(e) => setField('invoice_type', e.target.value)} className={headerInputClass}>
                                {(meta.types || ['Facture']).map((t) => (
                                    <option key={t} value={t}>{t}</option>
                                ))}
                            </select>
                        </Field>
                    </div>

                    {/* Saisie à gauche · Factures compte et stock dispo à droite */}
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(420px,480px)] gap-3 min-h-0 flex-1">
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[280px]">
                            <div className="px-3 py-2 bg-[#1e3a5f] text-white flex items-center justify-between shrink-0 border-b-2 border-brand-orange">
                                <p className="text-[11px] font-bold uppercase tracking-wide">Tableau de saisie</p>
                            </div>
                            <div className="overflow-auto flex-1 min-h-0">
                                <table className="w-full text-xs table-fixed min-w-[560px]">
                                    <colgroup>
                                        <col style={{ width: '11%' }} />
                                        <col style={{ width: '30%' }} />
                                        <col style={{ width: '9%' }} />
                                        <col style={{ width: '10%' }} />
                                        <col style={{ width: '11%' }} />
                                        <col style={{ width: '12%' }} />
                                        <col style={{ width: '17%' }} />
                                    </colgroup>
                                    <thead className="sticky top-0 z-10">
                                        <tr className="bg-[#1e3a5f]">
                                            {['Réf', 'Désignation', 'Qté', 'Prix/U', 'Remise', 'Sous-total', ''].map((h) => (
                                                <th key={h || 'x'} className="px-1.5 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.08em] text-white border-b-2 border-brand-orange">
                                                    {h}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {lines.map((line) => (
                                            <tr key={line.key} className="border-b border-slate-100 dark:border-slate-800">
                                                <td className="px-1 py-1 align-middle"><input value={line.article_reference} onChange={(e) => { onLineChange(line.key, 'article_reference', e.target.value); openArticleMenu(line.key, 'article_reference', e.currentTarget); }} onMouseDown={(e) => openArticleMenu(line.key, 'article_reference', e.currentTarget)} onFocus={(e) => onRefFocus(line.key, e)} onBlur={() => { setArticleMenu(null); finishLineEntry(line.key, 'article_reference'); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setArticleMenu(null); finishLineEntry(line.key, 'article_reference'); } }} className={lineInput} autoComplete="off" /></td>
                                                <td className="px-1 py-1 align-middle"><input required value={line.description} onChange={(e) => { onLineChange(line.key, 'description', e.target.value); openArticleMenu(line.key, 'description', e.currentTarget); }} onMouseDown={(e) => openArticleMenu(line.key, 'description', e.currentTarget)} onFocus={(e) => openArticleMenu(line.key, 'description', e.currentTarget)} onBlur={() => { setArticleMenu(null); finishLineEntry(line.key, 'description'); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setArticleMenu(null); finishLineEntry(line.key, 'description'); } }} className={lineInput} autoComplete="off" /></td>
                                                <td className="px-1 py-1 align-middle"><input required value={line.quantity} onChange={(e) => onLineChange(line.key, 'quantity', e.target.value)} onBlur={() => finishLineEntry(line.key, 'quantity')} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); finishLineEntry(line.key, 'quantity'); } }} className={lineInput} /></td>
                                                <td className="px-1 py-1 align-middle"><input required value={line.unit_price} onChange={(e) => onLineChange(line.key, 'unit_price', e.target.value)} className={lineInput} /></td>
                                                <td className="px-1 py-1 align-middle"><input value={line.remise} onChange={(e) => onLineChange(line.key, 'remise', e.target.value)} className={lineInput} /></td>
                                                <td className="px-1.5 py-1 align-middle">
                                                    <div
                                                        className="w-full rounded-md border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/50 px-1.5 py-1 text-[11px] text-center font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap overflow-hidden text-ellipsis"
                                                        title={formatMontant(lineSubtotal(line))}
                                                    >
                                                        {formatMontant(lineSubtotal(line))}
                                                    </div>
                                                </td>
                                                <td className="px-0.5 py-1 text-center align-middle">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            title="Retirer l'article"
                                                            disabled={lines.length <= 1}
                                                            onClick={() => {
                                                                const prev = linesRef.current;
                                                                if (prev.length <= 1) return;
                                                                const next = prev.filter((l) => l.key !== line.key);
                                                                linesRef.current = next;
                                                                setLines(next);
                                                                setCommittedLines(next);
                                                            }}
                                                            className="p-1 rounded-md border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 disabled:opacity-30"
                                                        >
                                                            <Minus className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title="Ajouter un article"
                                                            onClick={() => setLines((prev) => {
                                                                const nextLine = emptyLine();
                                                                const idx = prev.findIndex((l) => l.key === line.key);
                                                                if (idx < 0) return [...prev, nextLine];
                                                                const next = [...prev];
                                                                next.splice(idx + 1, 0, nextLine);
                                                                return next;
                                                            })}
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
                            <div className="flex flex-wrap justify-end gap-4 px-3 py-2 text-xs bg-[#1e3a5f]/[0.06] dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-700 shrink-0">
                                <span>HT : <strong>{formatMontant(totals.ht)}</strong></span>
                                <span>TVA : <strong>{formatMontant(totals.tva)}</strong></span>
                                <span>TTC : <strong className="text-orange-600">{formatMontant(totals.ttc)}</strong></span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 min-h-0">
                            {/* Factures déjà saisies (même compte) — pour voir le N° à taper */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[160px] flex-1 shadow-sm">
                                <div className="px-3 py-2.5 bg-[#1e3a5f] text-white flex items-center justify-between shrink-0 gap-1 border-b-2 border-brand-orange">
                                    <p className="text-[11px] font-bold uppercase tracking-wide flex items-center gap-1.5 truncate">
                                        <Receipt className="w-3.5 h-3.5 shrink-0" /> Factures compte
                                    </p>
                                    {form.depot && (
                                        <button type="button" onClick={() => loadCompteInvoices(form.depot)} className="text-[9px] font-semibold text-white/80 hover:text-white shrink-0">
                                            ↻
                                        </button>
                                    )}
                                </div>
                                <div className="overflow-auto flex-1 min-h-0">
                                    {!form.depot ? (
                                        <p className="px-2 py-5 text-center text-[11px] text-slate-400">Choisir un compte</p>
                                    ) : (
                                        <table className="w-full text-[11px] table-fixed">
                                            <thead className="sticky top-0 z-10">
                                                <tr className="bg-[#1e3a5f]">
                                                    <th className="w-[40%] px-2 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange">N° Fact</th>
                                                    <th className="w-[24%] px-1.5 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange">Date</th>
                                                    <th className="px-2 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange">Client</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {compteInvoicesLoading ? (
                                                    <tr><td colSpan={3} className="px-2 py-4 text-center text-slate-400">…</td></tr>
                                                ) : compteInvoices.length ? compteInvoices.map((inv) => (
                                                    <tr
                                                        key={inv.id}
                                                        className="border-b border-slate-100 dark:border-slate-800 cursor-pointer hover:bg-indigo-50/60 dark:hover:bg-slate-800/60"
                                                        title="Réutiliser ce N° comme base"
                                                        onClick={() => setField('reference', inv.reference || '')}
                                                    >
                                                        <td className="px-2 py-1.5 text-center font-mono font-bold whitespace-nowrap text-brand-navy dark:text-orange-400">{inv.reference || '—'}</td>
                                                        <td className="px-1.5 py-1.5 text-center whitespace-nowrap text-slate-600 dark:text-slate-300">{inv.invoice_date || '—'}</td>
                                                        <td className="px-2 py-1.5 text-center truncate" title={inv.client_name || ''}>{inv.client_name || '—'}</td>
                                                    </tr>
                                                )) : (
                                                    <tr><td colSpan={3} className="px-2 py-4 text-center text-slate-400">Aucune facture</td></tr>
                                                )}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>

                            {/* Stock dispo en bas */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[160px] flex-1 shadow-sm">
                                <div className="px-3 py-2.5 bg-[#1e3a5f] text-white flex items-center justify-between shrink-0 gap-1 border-b-2 border-brand-orange">
                                    <p className="text-[11px] font-bold uppercase tracking-wide flex items-center gap-1.5 truncate">
                                        <Package className="w-3.5 h-3.5 shrink-0" /> Stock dispo
                                    </p>
                                    {form.depot && (
                                        <button type="button" onClick={() => loadStock(form.depot)} className="text-[9px] font-semibold text-white/80 hover:text-white shrink-0">
                                            ↻
                                        </button>
                                    )}
                                </div>
                                <div className="overflow-auto flex-1 min-h-0">
                                    {!form.depot ? (
                                        <p className="px-2 py-5 text-center text-[11px] text-slate-400">Choisir un compte</p>
                                    ) : (
                                        <table className="w-full text-[11px] table-fixed">
                                            <thead className="sticky top-0 z-10">
                                                <tr className="bg-[#1e3a5f]">
                                                    <th className="px-2 py-2 text-left text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange">Art.</th>
                                                    <th className="w-[24%] px-1.5 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange">Qté dispo</th>
                                                    <th className="w-[24%] px-1.5 py-2 text-center text-white font-bold uppercase tracking-wide border-b-2 border-brand-orange">Stc fina</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {stockLoading ? (
                                                    <tr><td colSpan={3} className="px-2 py-4 text-center text-slate-400">…</td></tr>
                                                ) : stockRows.length ? stockRows.map((s) => {
                                                    const key = s.article_key || articleKey(s.reference, s.designation);
                                                    const dispo = Number(s.stock_actuel) || 0;
                                                    const fina = dispo + (restoredQty[key] || 0) - (enteredQty[key] || 0);
                                                    return (
                                                    <tr key={key} data-stock-key={key} className={`border-b border-slate-100 dark:border-slate-800 hover:bg-emerald-50/50 dark:hover:bg-slate-800/50 ${flashKey === key ? 'stock-flash' : ''}`}>
                                                        <td className="px-2 py-1.5 text-left leading-tight">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="font-mono text-[10px] text-brand-navy dark:text-orange-400 truncate">{s.reference || '—'}</div>
                                                                    <div className="truncate text-slate-700 dark:text-slate-200" title={s.designation || ''}>{s.designation || '—'}</div>
                                                                </div>
                                                                <button type="button" onClick={() => pickStockArticle(s)} className="inline-flex shrink-0 rounded bg-brand-navy/10 text-brand-navy dark:bg-orange-500/15 dark:text-orange-400 p-0.5" title="Ajouter à la saisie">
                                                                    <Plus className="w-3 h-3" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                        <td className="px-1.5 py-1.5 text-center font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{formatQty(dispo)}</td>
                                                        <td className={`px-1.5 py-1.5 text-center font-bold tabular-nums ${fina < -0.0005 ? 'text-rose-600 dark:text-rose-400' : 'text-brand-navy dark:text-orange-400'}`}>{formatQty(fina)}</td>
                                                    </tr>
                                                    );
                                                }) : (
                                                    <tr><td colSpan={3} className="px-2 py-4 text-center text-slate-400">Vide</td></tr>
                                                )}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 shrink-0 pt-1">
                        <button type="button" onClick={closePanel} className="btn-muted text-sm">Annuler</button>
                        <button type="submit" disabled={saving} className="btn-primary text-sm">
                            {saving ? 'Enregistrement…' : (editingId ? 'Enregistrer' : 'Valider')}
                        </button>
                    </div>
                    {articleMenu && createPortal(
                        <div
                            ref={articleMenuRef}
                            role="listbox"
                            style={{ position: 'fixed', top: articleMenu.top, left: articleMenu.left, width: articleMenu.width, zIndex: 90 }}
                            className="max-h-56 overflow-auto rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 shadow-xl"
                        >
                            {articleMenuOptions.length ? articleMenuOptions.map((stock) => (
                                <button
                                    key={stock.article_key || `${stock.reference}-${stock.designation}`}
                                    type="button"
                                    role="option"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => applyStockToLine(articleMenu.lineKey, stock)}
                                    className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-orange-50 dark:hover:bg-slate-700"
                                >
                                    <span className="font-mono text-[11px] font-bold text-brand-navy dark:text-orange-400">{stock.reference || '—'}</span>
                                    <span className="truncate text-[11px] text-slate-600 dark:text-slate-200">{stock.designation || '—'}</span>
                                </button>
                            )) : (
                                <p className="px-2.5 py-2 text-center text-[11px] text-slate-400">Aucun article</p>
                            )}
                        </div>,
                        document.body,
                    )}
                </form>
            ) : (
                <TableChrome
                    title="Factures de vente"
                    count={rows.length}
                    tone="navy"
                    visibility={visibility}
                    className="flex min-h-0 min-w-0 flex-1 flex-col"
                    actions={(
                        <button type="button" onClick={openPanel} className={toolbarBtnPrimary}>
                            <Plus className="w-4 h-4" /> Nouvelle facture
                        </button>
                    )}
                    filters={(
                        <>
                            <input type="month" value={filters.mois} onChange={(e) => setFilter('mois', e.target.value)} className={`${tableFilterClass} w-36`} title="Mois" />
                            <select value={filters.depot} onChange={(e) => setFilter('depot', e.target.value)} className={`${tableFilterClass} w-40`} title="Compte">
                                <option value="" className="text-slate-900">Tous les comptes</option>
                                {DEPOTS.map((d) => (
                                    <option key={d.value} value={d.value} className="text-slate-900">{d.label}</option>
                                ))}
                            </select>
                            <button type="button" onClick={load} disabled={loading} className={toolbarBtnGhost} title="Actualiser">
                                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                            </button>
                            <button type="button" onClick={() => setFilters({ mois: '', depot: '' })} className={toolbarBtnGhost} title="Réinitialiser">
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </>
                    )}
                    kpis={(
                        <>
                            <TableKpiChip label="Factures" value={summary.count} icon={Receipt} tone="white" />
                            <TableKpiChip label="Total TTC" value={formatMontant(summary.total_ttc)} icon={Banknote} tone="emerald" />
                        </>
                    )}
                >
                    <div className="lg:hidden flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain touch-pan-y">
                        <MobileCardList loading={loading} empty="Aucune facture de vente">
                            {rows.map((row) => {
                                const paid = row.status === 'payee' || (Number(row.solde) || 0) <= 0.009;
                                return (
                                    <MobileRecordCard
                                        key={row.id}
                                        className={paid ? 'border-emerald-300/70 dark:border-emerald-700/60' : ''}
                                        title={row.reference || '—'}
                                        subtitle={row.client_name || '—'}
                                        badge={(
                                            <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                paid
                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                            }`}>
                                                {paid ? 'Payée' : 'Ouverte'}
                                            </span>
                                        )}
                                        metrics={[
                                            { label: 'TTC', value: formatMontant(row.total_ttc), className: paid ? 'text-emerald-700 dark:text-emerald-300' : 'text-brand-navy dark:text-orange-400' },
                                            { label: 'Compte', value: row.depot_label || '—', className: 'text-slate-700 dark:text-slate-200' },
                                            { label: 'Type', value: row.invoice_type || '—', className: 'text-slate-700 dark:text-slate-200' },
                                        ]}
                                        fields={[
                                            { label: 'Date', value: row.invoice_date || '—' },
                                            { label: 'Statut', value: row.statut || '—' },
                                            { label: 'ICE', value: row.ice || '—', full: true },
                                        ]}
                                        actions={[
                                            ...(visibility.canSaisir ? [{ label: 'Modifier', icon: Pencil, color: 'amber', onClick: () => openEdit(row) }] : []),
                                            ...(visibility.canSaisir && !paid ? [{ label: 'Payer', icon: Banknote, color: 'emerald', onClick: () => openPay(row) }] : []),
                                            ...(visibility.canImprimer ? [{ label: 'Imprimer', icon: Printer, color: 'slate', onClick: () => setPrintRow(row) }] : []),
                                            ...(visibility.canSupprimer ? [{ label: 'Supprimer', icon: Trash2, color: 'red', onClick: () => handleDelete(row) }] : []),
                                        ]}
                                    />
                                );
                            })}
                        </MobileCardList>
                    </div>
                    <div className="hidden lg:block overflow-x-auto">
                        <table className="w-full text-sm min-w-[980px]">
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                    {headers.map((h) => (
                                        <th key={h} className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400 text-center">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {loading ? (
                                    [...Array(4)].map((_, i) => (
                                        <tr key={i}>
                                            {headers.map((__, j) => (
                                                <td key={j} className="px-3 py-3"><div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[70px]" /></td>
                                            ))}
                                        </tr>
                                    ))
                                ) : rows.length ? rows.map((row) => {
                                    const paid = row.status === 'payee' || (Number(row.solde) || 0) <= 0.009;
                                    return (
                                    <tr
                                        key={row.id}
                                        className={paid
                                            ? 'bg-emerald-50/90 dark:bg-emerald-900/25 hover:bg-emerald-100/90 dark:hover:bg-emerald-900/35'
                                            : 'hover:bg-blue-50/40 dark:hover:bg-slate-800/40'}
                                    >
                                        <td className="px-3 py-2.5 text-center text-slate-800 dark:text-white">{row.invoice_date || '—'}</td>
                                        <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold text-brand-navy dark:text-orange-400">{row.reference}</td>
                                        <td className="px-3 py-2.5 text-center text-xs text-slate-800 dark:text-white">{row.depot_label || '—'}</td>
                                        <td className="px-3 py-2.5 text-center font-medium text-slate-800 dark:text-white">{row.client_name || '—'}</td>
                                        <td className="px-3 py-2.5 text-center text-xs text-slate-800 dark:text-white">{row.statut || '—'}</td>
                                        <td className="px-3 py-2.5 text-center text-xs text-slate-800 dark:text-white">{row.invoice_type || '—'}</td>
                                        <td className="px-3 py-2.5 text-center text-xs text-slate-800 dark:text-white">{row.ice || '—'}</td>
                                        <td className={`px-3 py-2.5 text-center tabular-nums font-semibold ${paid ? 'text-emerald-800 dark:text-emerald-300' : 'text-emerald-700 dark:text-emerald-400'}`}>{formatMontant(row.total_ttc)}</td>
                                        <td className="px-3 py-2.5 text-center">
                                            <div className="inline-flex items-center justify-center gap-0.5 relative">
                                                {visibility.canSaisir && (
                                                    <button type="button" onClick={() => openEdit(row)} className="p-1.5 rounded-lg text-slate-500 hover:text-brand-navy hover:bg-slate-100 dark:hover:bg-slate-800" title="Modifier">
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {visibility.canSaisir && (
                                                    <button
                                                        type="button"
                                                        disabled={paid}
                                                        onClick={() => openPay(row)}
                                                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 disabled:opacity-30 disabled:cursor-not-allowed"
                                                        title="Payer"
                                                    >
                                                        <Banknote className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {visibility.canImprimer && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPrintRow(row)}
                                                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                        title="Imprimer"
                                                    >
                                                        <Printer className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {visibility.canSupprimer && (
                                                    <button type="button" onClick={() => handleDelete(row)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" title="Supprimer">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                    );
                                }) : (
                                    <tr>
                                        <td colSpan={headers.length} className="px-4 py-12 text-center text-slate-400">
                                            Aucune facture de vente
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </TableChrome>
            )}

            {printRow && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50" onClick={() => setPrintRow(null)}>
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-xs rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
                    >
                        <div className="px-4 py-3 bg-[#1e3a5f] border-b-2 border-brand-orange flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
                                <Printer className="w-4 h-4" /> Imprimer
                            </h3>
                            <button type="button" onClick={() => setPrintRow(null)} className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 space-y-2">
                            <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-1">
                                Facture <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{printRow.reference}</span>
                            </p>
                            <button type="button" onClick={() => handlePrint(true)} className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800">
                                Avec en-tête
                            </button>
                            <button type="button" onClick={() => handlePrint(false)} className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800">
                                Sans en-tête
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {payRow && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50" onClick={closePay}>
                    <form
                        onSubmit={handlePaySubmit}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
                    >
                        <div className="px-4 py-3 bg-[#1e3a5f] border-b-2 border-brand-orange flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
                                <Banknote className="w-4 h-4" /> Paiement facture
                            </h3>
                            <button type="button" onClick={closePay} className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 space-y-3">
                            {payError && (
                                <div className="px-3 py-2 rounded-lg text-xs bg-red-50 text-red-700 border border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
                                    {payError}
                                </div>
                            )}
                            <div className="grid grid-cols-2 gap-2.5">
                                <Field label="Date facture">
                                    <input readOnly value={payRow.invoice_date || ''} className={`${inputClass} bg-slate-50 dark:bg-slate-800/80`} />
                                </Field>
                                <Field label="Réf N°">
                                    <input readOnly value={payRow.reference || ''} className={`${inputClass} bg-slate-50 dark:bg-slate-800/80 font-mono`} />
                                </Field>
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                <Field label="Montant">
                                    <input readOnly value={formatMontant(payAmount)} className={`${inputClass} bg-slate-50 dark:bg-slate-800/80 font-bold tabular-nums text-emerald-700 dark:text-emerald-400`} />
                                </Field>
                                <Field label="Base">
                                    <div className="flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
                                        {[
                                            { value: 'TTC', label: 'TTC' },
                                            { value: 'HT', label: 'HT' },
                                            { value: 'Exonere', label: 'Exonéré' },
                                        ].map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => setPayField('amount_basis', opt.value)}
                                                className={`flex-1 px-1.5 py-2 text-[11px] font-bold transition-colors ${
                                                    payForm.amount_basis === opt.value
                                                        ? 'bg-brand-navy text-white'
                                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </Field>
                            </div>
                            <Field label="Type">
                                <div className="flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
                                    {PAY_METHODS.map((m) => (
                                        <button
                                            key={m.value}
                                            type="button"
                                            onClick={() => setPayField('method', m.value)}
                                            className={`flex-1 px-1.5 py-2 text-[11px] font-bold transition-colors ${
                                                payForm.method === m.value
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                                            }`}
                                        >
                                            {m.label}
                                        </button>
                                    ))}
                                </div>
                            </Field>
                            <div className="grid grid-cols-2 gap-2.5">
                                <Field label="N°">
                                    <input
                                        value={payForm.numero}
                                        onChange={(e) => setPayField('numero', e.target.value)}
                                        disabled={isEsp}
                                        className={`${inputClass} ${isEsp ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed' : ''}`}
                                    />
                                </Field>
                                <Field label="Bnq">
                                    <input
                                        value={payForm.banque}
                                        onChange={(e) => setPayField('banque', e.target.value)}
                                        disabled={isEsp}
                                        className={`${inputClass} ${isEsp ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed' : ''}`}
                                    />
                                </Field>
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                <Field label="Nom tiré">
                                    <input
                                        value={payForm.nom_tire}
                                        onChange={(e) => setPayField('nom_tire', e.target.value)}
                                        disabled={isEsp}
                                        className={`${inputClass} ${isEsp ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed' : ''}`}
                                    />
                                </Field>
                                <Field label="Date encaiss.">
                                    <input
                                        type="date"
                                        value={payForm.date_encaiss}
                                        onChange={(e) => setPayField('date_encaiss', e.target.value)}
                                        disabled={isEsp}
                                        className={`${inputClass} ${isEsp ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed' : ''}`}
                                    />
                                </Field>
                            </div>
                            <div className="flex justify-end gap-2 pt-1">
                                <button type="button" onClick={closePay} className="btn-muted text-sm">Annuler</button>
                                <button type="submit" disabled={paying || payAmount <= 0} className="btn-primary text-sm">
                                    {paying ? '…' : 'Valider'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}

        </div>
    );
}
