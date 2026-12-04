import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Coins, RefreshCw, X } from 'lucide-react';
import api from '../../lib/api';
import { Panel, fmt, inputClass, FilterField } from './AnalysisParts';

const ETAT_LABELS = {
    credit: { label: 'Crédit', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
    a_recuperer: { label: 'À récupérer', className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
    recu: { label: 'Remboursé', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
};

const today = () => new Date().toISOString().slice(0, 10);

function RefundModal({ row, mode, onClose, onSaved }) {
    const isReceive = mode === 'recevoir';
    const [montant, setMontant] = useState(String(isReceive ? (row.demande || row.surplus) : (row.demande || row.surplus)));
    const [date, setDate] = useState(today());
    const [remarque, setRemarque] = useState(row.remarque || '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
            await api.post(`/supplier-analysis/surplus/${row.payment_id}`, {
                action: mode,
                montant: Number(String(montant).replace(',', '.')),
                date,
                remarque: remarque || null,
            });
            onSaved();
        } catch (err) {
            setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement');
        } finally {
            setSaving(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <form
                onSubmit={submit}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
            >
                <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-brand-navy to-blue-800">
                    <div>
                        <p className="text-[10px] uppercase tracking-wider text-blue-100">{isReceive ? 'Remboursement reçu' : 'Demande de remboursement'}</p>
                        <p className="text-sm font-bold text-white">{row.fournisseur} · {row.reference}</p>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10" aria-label="Fermer">
                        <X className="w-4 h-4" />
                    </button>
                </div>
                <div className="p-5 space-y-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Surplus du règlement : <strong className="tabular-nums text-slate-800 dark:text-white">{fmt(row.surplus)}</strong>
                        {isReceive ? <> · Demandé : <strong className="tabular-nums text-slate-800 dark:text-white">{fmt(row.demande)}</strong></> : null}
                    </p>
                    <FilterField label={isReceive ? 'Total reçu' : 'Montant à récupérer'}>
                        <input type="number" step="0.01" min="0.01" value={montant} onChange={(e) => setMontant(e.target.value)} className={inputClass} required />
                    </FilterField>
                    <FilterField label={isReceive ? 'Date de réception' : 'Date de la demande'}>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                    </FilterField>
                    <FilterField label="Remarque">
                        <input type="text" maxLength={500} value={remarque} onChange={(e) => setRemarque(e.target.value)} className={inputClass} />
                    </FilterField>
                    {error ? <p className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</p> : null}
                </div>
                <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-100 dark:border-slate-800">
                    <button type="button" onClick={onClose} className="btn-secondary text-xs px-4">Annuler</button>
                    <button type="submit" disabled={saving} className="btn-primary text-xs px-4">{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
                </div>
            </form>
        </div>,
        document.body,
    );
}

export default function SurplusTracker({ supplierId, exercice, mois, canSaisir, refreshKey = 0, onChanged }) {
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({ count: 0, total_surplus: 0, total_credit: 0, total_attendu: 0, total_recu: 0 });
    const [etat, setEtat] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modal, setModal] = useState(null);

    const load = useCallback(() => {
        setLoading(true);
        setError('');
        const params = {};
        if (supplierId) params.supplier_id = supplierId;
        if (exercice) params.exercice = exercice;
        if (mois) params.mois = mois;
        if (etat) params.etat = etat;
        api.get('/supplier-analysis/surplus', { params })
            .then((r) => {
                setRows(r.data.data ?? []);
                setMeta(r.data.meta ?? {});
            })
            .catch(() => {
                setRows([]);
                setError('Impossible de charger les surplus.');
            })
            .finally(() => setLoading(false));
    }, [supplierId, exercice, mois, etat]);

    useEffect(() => { load(); }, [load, refreshKey]);

    const afterSave = () => {
        setModal(null);
        load();
        onChanged?.();
    };

    const cancelRefund = async (row) => {
        if (!window.confirm(`Remettre le surplus de ${row.reference} en crédit disponible ?`)) return;
        try {
            await api.post(`/supplier-analysis/surplus/${row.payment_id}`, { action: 'annuler' });
            afterSave();
        } catch (err) {
            window.alert(err.response?.data?.message || 'Action impossible');
        }
    };

    return (
        <Panel
            title="Suivi des surplus (crédit · à récupérer · remboursé)"
            icon={Coins}
            bodyClass="p-0"
            right={(
                <div className="flex items-center gap-2">
                    <select value={etat} onChange={(e) => setEtat(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-1 text-[11px] font-semibold outline-none">
                        <option value="">Tous les états</option>
                        <option value="credit">Crédit disponible</option>
                        <option value="a_recuperer">À récupérer</option>
                        <option value="recu">Remboursé</option>
                    </select>
                    <button type="button" onClick={load} disabled={loading} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Actualiser">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            )}
        >
            {error ? <p className="p-4 text-sm text-red-500">{error}</p> : null}
            <div className="overflow-x-auto">
                <table className="w-full text-xs min-w-[960px]">
                    <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                            {['Date', 'Réf', 'Fournisseur', 'Statut', 'Montant', 'Affecté', 'Surplus', 'Crédit', 'À récupérer', 'Reçu', 'État', 'Âge', ''].map((h) => (
                                <th key={h || 'act'} className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-center whitespace-nowrap">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {loading ? (
                            [...Array(3)].map((_, i) => (
                                <tr key={i}>{[...Array(13)].map((__, j) => (
                                    <td key={j} className="px-3 py-3"><div className="h-3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto max-w-[60px]" /></td>
                                ))}</tr>
                            ))
                        ) : rows.length ? rows.map((row) => {
                            const badge = ETAT_LABELS[row.etat] || ETAT_LABELS.credit;
                            return (
                                <tr key={row.payment_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="px-3 py-2 text-center text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.payment_date}</td>
                                    <td className="px-3 py-2 text-center font-mono font-semibold text-brand-navy dark:text-blue-400">{row.reference}</td>
                                    <td className="px-3 py-2 text-center font-medium text-slate-800 dark:text-white">{row.fournisseur}</td>
                                    <td className="px-3 py-2 text-center text-slate-600 dark:text-slate-300">{row.statut}</td>
                                    <td className="px-3 py-2 text-center tabular-nums">{fmt(row.montant)}</td>
                                    <td className="px-3 py-2 text-center tabular-nums">
                                        {row.non_affecte ? <span className="text-amber-600 dark:text-amber-400 font-semibold" title="Aucune affectation à un bon">non affecté</span> : fmt(row.affecte)}
                                    </td>
                                    <td className="px-3 py-2 text-center tabular-nums font-bold text-violet-600 dark:text-violet-400">{fmt(row.surplus)}</td>
                                    <td className="px-3 py-2 text-center tabular-nums text-emerald-600 dark:text-emerald-400">{fmt(row.credit)}</td>
                                    <td className="px-3 py-2 text-center tabular-nums text-orange-600 dark:text-orange-400">{fmt(row.attendu)}</td>
                                    <td className="px-3 py-2 text-center tabular-nums text-blue-600 dark:text-blue-400">{fmt(row.recu)}</td>
                                    <td className="px-3 py-2 text-center">
                                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.className}`}>{badge.label}</span>
                                    </td>
                                    <td className="px-3 py-2 text-center tabular-nums text-slate-500 whitespace-nowrap">{row.age_jours} j</td>
                                    <td className="px-3 py-2 text-center whitespace-nowrap">
                                        {canSaisir ? (
                                            <div className="flex items-center justify-center gap-1">
                                                {row.etat !== 'recu' && (
                                                    <button type="button" onClick={() => setModal({ row, mode: 'demander' })} className="rounded-md border border-orange-300 text-orange-700 dark:text-orange-300 px-2 py-1 text-[10px] font-bold hover:bg-orange-50 dark:hover:bg-orange-900/20">
                                                        {row.demande > 0 ? 'Modifier' : 'Rembourser'}
                                                    </button>
                                                )}
                                                {row.demande > 0 && row.etat !== 'recu' && (
                                                    <button type="button" onClick={() => setModal({ row, mode: 'recevoir' })} className="rounded-md border border-blue-300 text-blue-700 dark:text-blue-300 px-2 py-1 text-[10px] font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20">
                                                        Reçu
                                                    </button>
                                                )}
                                                {row.demande > 0 && row.recu <= 0.009 && (
                                                    <button type="button" onClick={() => cancelRefund(row)} className="rounded-md border border-slate-300 text-slate-600 dark:text-slate-300 px-2 py-1 text-[10px] font-bold hover:bg-slate-100 dark:hover:bg-slate-800">
                                                        Crédit
                                                    </button>
                                                )}
                                            </div>
                                        ) : null}
                                    </td>
                                </tr>
                            );
                        }) : (
                            <tr><td colSpan={13} className="px-4 py-10 text-center text-slate-400">Aucun surplus sur cette période</td></tr>
                        )}
                    </tbody>
                    {rows.length > 0 && (
                        <tfoot>
                            <tr className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200">
                                <td colSpan={6} className="px-3 py-2 text-right text-[10px] uppercase tracking-wider">Total ({meta.count})</td>
                                <td className="px-3 py-2 text-center tabular-nums text-violet-600 dark:text-violet-400">{fmt(meta.total_surplus)}</td>
                                <td className="px-3 py-2 text-center tabular-nums text-emerald-600 dark:text-emerald-400">{fmt(meta.total_credit)}</td>
                                <td className="px-3 py-2 text-center tabular-nums text-orange-600 dark:text-orange-400">{fmt(meta.total_attendu)}</td>
                                <td className="px-3 py-2 text-center tabular-nums text-blue-600 dark:text-blue-400">{fmt(meta.total_recu)}</td>
                                <td colSpan={3} />
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
            {modal ? <RefundModal row={modal.row} mode={modal.mode} onClose={() => setModal(null)} onSaved={afterSave} /> : null}
        </Panel>
    );
}
