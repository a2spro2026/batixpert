import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Banknote, Eye, X } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import ExercicePills, { currentExercice } from '../../components/ExercicePills';
import { MobileCardList } from '../../components/MobileRecordCard';

function formatMontant(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatQte(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

function SupplierPill({ value, options, onChange }) {
    return (
        <label className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
            <span className="shrink-0 uppercase tracking-wider text-[10px] opacity-80">Fournisseur</span>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="max-w-[11rem] cursor-pointer truncate border-0 bg-transparent p-0 pr-5 text-xs font-bold text-slate-800 focus:ring-0 dark:text-slate-100"
            >
                <option value="">Tous</option>
                {options.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
        </label>
    );
}

function statutKey(statut) {
    const s = String(statut || '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .trim();
    if (s === 'paye' || s === 'solde') return 'paye';
    if (s === 'imp' || s === 'impaye') return 'imp';
    if (s === 'devalide' || s === 'deva') return 'deva';
    if (s === 'repo' || s === 'reporte' || s === 'report') return 'repo';
    return 'inst';
}

function statutBadgeClass(statut) {
    const key = statutKey(statut);
    if (key === 'paye') return 'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700';
    if (key === 'imp') return 'bg-red-100 text-red-700 border border-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-700';
    if (key === 'deva') return 'bg-violet-100 text-violet-700 border border-violet-200 dark:bg-violet-900/40 dark:text-violet-300 dark:border-violet-700';
    if (key === 'repo') return 'bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700';
    return 'bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700';
}

function ViewModal({ row, onClose }) {
    if (!row) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50" onClick={onClose}>
            <div className="bg-white dark:bg-slate-900 w-full sm:max-w-2xl sm:rounded-2xl rounded-t-2xl max-h-[90dvh] overflow-auto" onClick={(e) => e.stopPropagation()}>
                <div className="sticky top-0 px-4 py-3 bg-gradient-to-r from-brand-navy to-blue-800 text-white flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-[10px] uppercase text-blue-100">Bon de vente</p>
                        <h3 className="font-bold truncate">{row.reference}</h3>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 rounded-lg bg-white/15 shrink-0" title="Fermer" aria-label="Fermer">
                        <X className="w-4 h-4" />
                    </button>
                </div>
                <div className="p-4 space-y-3 text-sm text-slate-800 dark:text-slate-100">
                    <div className="grid grid-cols-3 gap-2 items-start">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">B-V</p>
                            <p className="font-mono text-[13px] font-bold text-brand-navy dark:text-orange-400 truncate">{row.reference}</p>
                        </div>
                        <div className="min-w-0 text-center">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Date</p>
                            <p className="text-[13px] font-semibold tabular-nums">{row.order_date || '—'}</p>
                        </div>
                        <div className="min-w-0 text-right">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Fournisseur</p>
                            <p className="portal-supplier-glow text-[13px] truncate" title={row.fournisseur || ''}>{row.fournisseur || '—'}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Montant</p>
                            <p className="text-[13px] font-bold underline decoration-2 underline-offset-2 text-slate-900 dark:text-white tabular-nums truncate">
                                {formatMontant(row.montant)}
                            </p>
                        </div>
                        <div className="min-w-0 text-right">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Solde</p>
                            <p className="text-[13px] font-bold text-red-600 dark:text-red-400 tabular-nums truncate">
                                {formatMontant(row.solde)}
                            </p>
                        </div>
                    </div>
                    <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                <tr>
                                    {['Réf', 'Désignation', 'U', 'Qté', 'P/U', 'Total'].map((h) => (
                                        <th key={h} className="px-2 py-2 text-center">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="text-slate-700 dark:text-slate-200">
                                {(row.items || []).map((i, idx) => (
                                    <tr key={idx} className="border-t border-slate-100 dark:border-slate-800">
                                        <td className="px-2 py-2 text-center">{i.article_ref || '—'}</td>
                                        <td className="px-2 py-2 text-center">{i.description || '—'}</td>
                                        <td className="px-2 py-2 text-center">{i.unit || '—'}</td>
                                        <td className="px-2 py-2 text-center">{i.quantity ?? '—'}</td>
                                        <td className="px-2 py-2 text-center">{formatMontant(i.unit_price)}</td>
                                        <td className="px-2 py-2 text-center font-bold">{formatMontant(i.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

function PaymentsPanel({ order, onClose }) {
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({ count: 0, total_affecte: 0, solde: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!order?.id) return;
        setLoading(true);
        api.get(`/portal/orders/${order.id}/payments`)
            .then((r) => {
                setRows(r.data.data ?? []);
                setMeta(r.data.meta ?? { count: 0, total_affecte: 0, solde: 0 });
            })
            .catch(() => {
                setRows([]);
                setMeta({ count: 0, total_affecte: 0, solde: 0 });
            })
            .finally(() => setLoading(false));
    }, [order?.id]);

    if (!order) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50" onClick={onClose}>
            <div
                className="bg-white dark:bg-slate-900 w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90dvh] overflow-auto shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="sticky top-0 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-[10px] uppercase text-emerald-100">Règlements du bon</p>
                        <h3 className="font-bold truncate">{order.reference}</h3>
                        <p className="text-xs text-emerald-100 mt-0.5">
                            {order.order_date || '—'} ·{' '}
                            <span className="portal-supplier-glow">{order.fournisseur || '—'}</span>
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 rounded-lg bg-white/15" aria-label="Fermer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-4 space-y-3">
                    <div className="rounded-xl border border-amber-300/70 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-950/30 px-3 py-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700/80 dark:text-amber-300/80">Date échéance</p>
                        <p className="portal-echeance-glow text-base tabular-nums mt-0.5">{order.echeance || '—'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                            <p className="text-[10px] uppercase text-slate-400">Total affecté</p>
                            <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatMontant(meta.total_affecte)}</p>
                        </div>
                        <div className="rounded-xl bg-red-50 dark:bg-red-900/20 p-3">
                            <p className="text-[10px] uppercase text-red-400">Solde bon</p>
                            <p className="text-sm font-bold tabular-nums text-red-600 dark:text-red-400">{formatMontant(meta.solde)}</p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="space-y-2">
                            {[...Array(3)].map((_, i) => (
                                <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                            ))}
                        </div>
                    ) : rows.length ? (
                        <div className="space-y-2.5">
                            {rows.map((row) => (
                                <div
                                    key={row.allocation_id || row.id}
                                    className="rounded-2xl border border-slate-200 dark:border-slate-700 border-l-[4px] !border-l-emerald-500 bg-gradient-to-br from-white to-emerald-50/40 dark:from-slate-900 dark:to-emerald-950/20 p-3.5 space-y-2"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="font-mono text-[13px] font-bold text-brand-navy dark:text-orange-400">{row.reference}</p>
                                        <div className="text-right shrink-0 space-y-1">
                                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statutBadgeClass(row.statut)}`}>
                                                {row.statut || 'Inst'}
                                            </span>
                                            <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{row.payment_date || '—'}</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Type</p>
                                            <p className="text-[13px] font-medium text-slate-800 dark:text-slate-100">{row.reglement || '—'}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">N°</p>
                                            <p className="text-[13px] font-medium text-slate-800 dark:text-slate-100 truncate">{row.numero || '—'}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Échéance</p>
                                            <p className="portal-echeance-glow text-[13px] tabular-nums">{row.date_decaissement || '—'}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Affecté</p>
                                            <p className="text-[13px] font-bold underline decoration-2 underline-offset-2 text-slate-900 dark:text-white tabular-nums">
                                                {formatMontant(row.amount)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">Aucun règlement lié à ce bon</p>
                    )}
                </div>
            </div>
        </div>
    );
}

function OrderMobileCard({ row, onOpen, onPayments }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 border-l-[4px] !border-l-brand-navy dark:!border-l-orange-400 shadow-md bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950">
            <button type="button" onClick={onOpen} className="w-full text-left px-3.5 pt-3 pb-2 active:bg-slate-50 dark:active:bg-slate-800/50">
                <div className="grid grid-cols-3 gap-2 items-start">
                    <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">B-V</p>
                        <p className="font-mono text-[13px] font-bold text-brand-navy dark:text-orange-400 truncate">{row.reference}</p>
                    </div>
                    <div className="min-w-0 text-center">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Date</p>
                        <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{row.order_date || '—'}</p>
                    </div>
                    <div className="min-w-0 text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Fournisseur</p>
                        <p className="portal-supplier-glow text-[13px] truncate" title={row.fournisseur || ''}>{row.fournisseur || '—'}</p>
                    </div>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Montant</p>
                        <p className="text-[13px] font-bold underline decoration-2 underline-offset-2 text-slate-900 dark:text-white tabular-nums truncate">
                            {formatMontant(row.montant)}
                        </p>
                    </div>
                    <div className="min-w-0 text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Solde</p>
                        <p className="text-[13px] font-bold text-red-600 dark:text-red-400 tabular-nums truncate">
                            {formatMontant(row.solde)}
                        </p>
                    </div>
                </div>
            </button>

            <div className="flex border-t border-slate-100 dark:border-slate-800">
                <button
                    type="button"
                    onClick={onPayments}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300 active:bg-emerald-50 dark:active:bg-emerald-900/20"
                >
                    <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                        <Banknote className="w-4 h-4" />
                    </span>
                    Paiements
                </button>
            </div>
        </div>
    );
}

export default function PortalOrdersPage() {
    const { setRefreshHandler, setRefreshing } = useOutletContext() || {};
    const { user } = useAuth();
    const navigate = useNavigate();
    const canSeePayments = !!user?.permissions?.includes('portal.payments');
    const [exercice, setExercice] = useState(currentExercice);
    const [fournisseur, setFournisseur] = useState('');
    const [fournisseurs, setFournisseurs] = useState([]);
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({ count: 0, total_debit: 0, total_credit: 0, total_coffre: 0, total_qte: 0 });
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState(null);
    const [paymentsFor, setPaymentsFor] = useState(null);

    const load = useCallback(() => {
        setLoading(true);
        setRefreshing?.(true);
        const params = { exercice };
        if (fournisseur) params.fournisseur = fournisseur;
        api.get('/portal/orders', { params })
            .then((r) => {
                setRows(r.data.data ?? []);
                setMeta(r.data.meta ?? { count: 0, total_debit: 0, total_credit: 0, total_coffre: 0, total_qte: 0 });
                setFournisseurs(r.data.meta?.fournisseurs ?? []);
            })
            .catch(() => setRows([]))
            .finally(() => {
                setLoading(false);
                setRefreshing?.(false);
            });
    }, [exercice, fournisseur, setRefreshing]);

    useEffect(() => {
        setRefreshHandler?.(load);
        return () => setRefreshHandler?.(null);
    }, [load, setRefreshHandler]);

    useEffect(() => { load(); }, [load]);

    return (
        <div className="flex flex-col flex-1 min-h-0 min-w-0 overflow-hidden">
            <ViewModal row={view} onClose={() => setView(null)} />
            <PaymentsPanel order={paymentsFor} onClose={() => setPaymentsFor(null)} />

            <div className="shrink-0 space-y-2 pb-2.5">
                <div className="flex flex-wrap items-center justify-end gap-2">
                    <SupplierPill
                        value={fournisseur}
                        options={fournisseurs}
                        onChange={setFournisseur}
                    />
                    <ExercicePills
                        value={exercice}
                        onChange={(year) => { setExercice(year); setFournisseur(''); }}
                        tone="dark"
                    />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                    <div className="rounded-xl bg-gradient-to-br from-blue-600 via-brand-navy to-slate-900 text-white p-2.5 sm:p-3 shadow-md min-w-0">
                        <p className="text-[9px] sm:text-[10px] font-bold uppercase text-blue-100 truncate">Débit</p>
                        <p className="text-sm sm:text-lg font-bold tabular-nums truncate">{formatMontant(meta.total_debit)}</p>
                        <p className="text-[9px] sm:text-[10px] text-blue-100/80 truncate"><span className="sm:hidden">Total bons</span><span className="hidden sm:inline">Total des bons de vente</span></p>
                    </div>
                    <button
                        type="button"
                        disabled={!canSeePayments}
                        onClick={() => canSeePayments && navigate('/portal/reglements')}
                        title={canSeePayments ? 'Voir tous mes règlements' : undefined}
                        className={`rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-800 text-white p-2.5 sm:p-3 shadow-md min-w-0 text-left transition ${canSeePayments ? 'cursor-pointer hover:brightness-110 active:scale-[0.98]' : 'cursor-default'}`}
                    >
                        <p className="text-[9px] sm:text-[10px] font-bold uppercase text-emerald-100 truncate flex items-center justify-between gap-1">
                            <span>Crédit</span>
                            {canSeePayments ? <span className="opacity-80">→</span> : null}
                        </p>
                        <p className="text-sm sm:text-lg font-bold tabular-nums truncate">{formatMontant(meta.total_credit)}</p>
                        <p className="text-[9px] sm:text-[10px] text-emerald-100/80 truncate"><span className="sm:hidden">Encaissé</span><span className="hidden sm:inline">Total encaissé</span></p>
                    </button>
                    <button
                        type="button"
                        disabled={!canSeePayments}
                        onClick={() => canSeePayments && navigate('/portal/reglements?solde=non_soldes')}
                        title={canSeePayments ? 'Voir les règlements non soldés' : undefined}
                        className={`rounded-xl bg-gradient-to-br from-orange-400 via-orange-500 to-orange-700 text-white p-2.5 sm:p-3 shadow-md min-w-0 text-left transition ${canSeePayments ? 'cursor-pointer hover:brightness-110 active:scale-[0.98]' : 'cursor-default'}`}
                    >
                        <p className="text-[9px] sm:text-[10px] font-bold uppercase text-orange-100 truncate flex items-center justify-between gap-1">
                            <span>Solde</span>
                            {canSeePayments ? <span className="opacity-80">→</span> : null}
                        </p>
                        <p className="text-sm sm:text-lg font-bold tabular-nums truncate">{formatMontant(meta.total_coffre)}</p>
                        <p className="text-[9px] sm:text-[10px] text-orange-100/80 truncate"><span className="sm:hidden">En coffre</span><span className="hidden sm:inline">Règlements en coffre</span></p>
                    </button>
                    <div className="rounded-xl bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-900 text-white p-2.5 sm:p-3 shadow-md min-w-0">
                        <p className="text-[9px] sm:text-[10px] font-bold uppercase text-violet-100 truncate">Total Qté</p>
                        <p className="text-sm sm:text-lg font-bold tabular-nums truncate">{formatQte(meta.total_qte)}</p>
                        <p className="text-[9px] sm:text-[10px] text-violet-100/80 truncate"><span className="sm:hidden">Qté livrée</span><span className="hidden sm:inline">Quantité totale</span></p>
                    </div>
                </div>
            </div>

            <div className="flex-1 min-h-0 min-w-0 glass-card max-w-full overflow-hidden border border-slate-200/60 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/60 flex flex-col">
                <div className="md:hidden flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
                    <MobileCardList loading={loading} empty="Aucun bon de vente">
                        {rows.map((row) => (
                            <OrderMobileCard
                                key={row.id}
                                row={row}
                                onOpen={() => setView(row)}
                                onPayments={() => setPaymentsFor(row)}
                            />
                        ))}
                    </MobileCardList>
                </div>

                <div className="hidden md:block flex-1 min-h-0 overflow-auto overscroll-contain">
                    <table className="w-full text-sm min-w-[760px]">
                        <thead className="sticky top-0 z-10">
                            <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {['Référence', 'Date', 'Fournisseur', 'Ville', 'Montant total', 'Solde', 'Actions'].map((h) => (
                                    <th key={h} className="px-3 py-3 text-[11px] font-bold uppercase text-center">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-100">
                            {loading ? (
                                [...Array(4)].map((_, i) => (
                                    <tr key={i}><td colSpan={7} className="px-3 py-3"><div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" /></td></tr>
                                ))
                            ) : rows.length ? rows.map((row) => (
                                <tr key={row.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40">
                                    <td className="px-3 py-2.5 text-center font-mono font-bold text-brand-navy dark:text-orange-400">{row.reference}</td>
                                    <td className="px-3 py-2.5 text-center">{row.order_date || '—'}</td>
                                    <td className="px-3 py-2.5 text-center">
                                        <span className="portal-supplier-glow">{row.fournisseur || '—'}</span>
                                    </td>
                                    <td className="px-3 py-2.5 text-center">{row.city || '—'}</td>
                                    <td className="px-3 py-2.5 text-center tabular-nums font-bold underline decoration-2 underline-offset-2">{formatMontant(row.montant)}</td>
                                    <td className="px-3 py-2.5 text-center tabular-nums font-bold text-red-600 dark:text-red-400">{formatMontant(row.solde)}</td>
                                    <td className="px-3 py-2.5">
                                        <div className="flex justify-center gap-1">
                                            <button type="button" onClick={() => setPaymentsFor(row)} className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30" title="Paiements"><Banknote className="w-4 h-4" /></button>
                                            <button type="button" onClick={() => setView(row)} className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30" title="Voir"><Eye className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr><td colSpan={7} className="px-3 py-12 text-center text-slate-400 dark:text-slate-500">Aucun bon de vente</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
