import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    AlertTriangle, BadgeCheck, Ban, BarChart3, Clock, Coins, FileText, PieChart, Printer,
    Receipt, RefreshCw, Repeat, Scale, Wallet,
} from 'lucide-react';
import api from '../lib/api';
import { downloadPdf, openPrintPreview } from '../lib/printDocument';
import { PageVisibilityHeader, usePageVisibility } from '../components/PageVisibility';
import ExercicePills, { currentExercice, monthOptionsForExercice } from '../components/ExercicePills';
import SurplusTracker from '../components/analysis/SurplusTracker';
import {
    BarsChart, DonutChart, FilterField, KpiTile, Panel, STATUS_COLORS, fmt, fmtPct, inputClass,
} from '../components/analysis/AnalysisParts';

const REPARTITION_META = {
    paye: { label: 'Payés', color: STATUS_COLORS.paye },
    inst: { label: 'En instance', color: STATUS_COLORS.inst },
    report: { label: 'Reportés', color: STATUS_COLORS.report },
    imp: { label: 'Impayés', color: STATUS_COLORS.imp },
    deva: { label: 'Dévalidés', color: STATUS_COLORS.deva },
    surplus: { label: 'Surplus', color: STATUS_COLORS.surplus },
};

const emptyData = {
    kpi: { commandes_ttc: 0, commandes_ht: 0, reglements_ttc: 0, reglements_net: 0, reste_a_payer: 0 },
    repartition: [],
    surplus: { total: 0, credit: 0, attendu: 0, recu: 0, pct_credit: 0, pct_attendu: 0, pct_recu: 0 },
    monthly: [],
    suppliers: [],
    indicateurs: {},
    alertes: {},
};

function sumBy(rows, key) {
    return rows.reduce((s, r) => s + (Number(r[key]) || 0), 0);
}

function Cell({ value, net, showNet, className = '' }) {
    return (
        <td className={`px-3 py-2 text-center tabular-nums ${className}`}>
            <div>{Number(value) ? fmt(value) : '—'}</div>
            {showNet && Number(value) ? <div className="text-[10px] font-medium text-slate-400">Net {fmt(net)}</div> : null}
        </td>
    );
}

function buildPrintHtml({ data, meta, supplierName, periodLabel }) {
    const showNet = meta.has_tva;
    const kpi = data.kpi;
    const row = (cells) => `<tr>${cells.map((c, i) => `<td style="${i === 0 ? 'text-align:left;' : 'text-align:right;'}">${c}</td>`).join('')}</tr>`;
    const head = (cells) => `<tr>${cells.map((c, i) => `<th style="${i === 0 ? 'text-align:left;' : 'text-align:right;'}">${c}</th>`).join('')}</tr>`;

    const rep = data.repartition.map((r) => row([
        REPARTITION_META[r.key]?.label || r.label,
        fmt(r.ttc),
        ...(showNet ? [r.net === null ? '—' : fmt(r.net)] : []),
        fmtPct(r.pct),
    ])).join('');

    const sup = data.suppliers.map((s) => row([
        s.fournisseur, fmt(s.commandes_ttc), fmt(s.paye), fmt(s.inst), fmt(s.report), fmt(s.imp), fmt(s.deva),
        fmt(s.surplus), fmt(s.credit), fmt(s.attendu), fmt(s.reste_a_payer),
    ])).join('');

    const tot = (k) => fmt(sumBy(data.suppliers, k));
    const al = data.alertes || {};
    const alertRow = (label, a) => row([label, String(a?.count ?? 0), fmt(a?.montant ?? 0)]);

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Analyse financière fournisseurs</title>
<style>
body{font-family:Arial,sans-serif;padding:24px;color:#1e293b;font-size:12px}
h1{color:#1e3a5f;margin:0 0 2px;font-size:20px} h2{color:#1e3a5f;font-size:14px;margin:18px 0 6px}
.sub{color:#64748b;margin-bottom:14px}
table{width:100%;border-collapse:collapse;margin-top:4px}
th,td{border:1px solid #e2e8f0;padding:6px 8px;font-size:11px}
th{background:#f1f5f9;font-weight:700}
.kpis{display:flex;flex-wrap:wrap;gap:8px} .kpi{border:1px solid #e2e8f0;border-radius:8px;padding:8px 12px;min-width:150px}
.kpi b{display:block;font-size:15px;color:#1e3a5f} .kpi span{font-size:10px;color:#64748b;text-transform:uppercase}
.total td{font-weight:700;background:#f8fafc}
</style></head><body>
<h1>BATIXPERT — Analyse financière fournisseurs</h1>
<p class="sub">${periodLabel} · ${supplierName} · Édité le ${new Date().toLocaleDateString('fr-FR')}</p>
<div class="kpis">
<div class="kpi"><span>Commandes TTC</span><b>${fmt(kpi.commandes_ttc)}</b></div>
<div class="kpi"><span>Règlements TTC</span><b>${fmt(kpi.reglements_ttc)}</b></div>
<div class="kpi"><span>Reste à payer</span><b>${fmt(kpi.reste_a_payer)}</b></div>
<div class="kpi"><span>Surplus</span><b>${fmt(data.surplus.total)}</b></div>
</div>
<h2>Répartition des règlements</h2>
<table>${head(['Catégorie', 'Montant TTC', ...(showNet ? ['Net (hors surplus)'] : []), '%'])}${rep}</table>
<h2>Situation par fournisseur (TTC)</h2>
<table>${head(['Fournisseur', 'Commandes', 'Payé', 'Instance', 'Reporté', 'Impayé', 'Dévalidé', 'Surplus', 'Crédit', 'À récupérer', 'Reste à payer'])}${sup}
<tr class="total"><td>Total</td>${['commandes_ttc', 'paye', 'inst', 'report', 'imp', 'deva', 'surplus', 'credit', 'attendu', 'reste_a_payer'].map((k) => `<td style="text-align:right">${tot(k)}</td>`).join('')}</tr></table>
<h2>Surplus : répartition</h2>
<table>${head(['Destination', 'Montant TTC', '%'])}
${row(['Crédit disponible', fmt(data.surplus.credit), fmtPct(data.surplus.pct_credit)])}
${row(['Remboursement attendu', fmt(data.surplus.attendu), fmtPct(data.surplus.pct_attendu)])}
${row(['Remboursement reçu', fmt(data.surplus.recu), fmtPct(data.surplus.pct_recu)])}</table>
<h2>Surplus à surveiller (tous exercices)</h2>
<table>${head(['Alerte', 'Nombre', 'Montant TTC'])}
${alertRow('Crédits > 30 jours', al.credit_30)}${alertRow('Crédits > 90 jours', al.credit_90)}
${alertRow('Remboursements en attente', al.remboursements_attente)}${alertRow('Surplus non affectés', al.non_affectes)}</table>
</body></html>`;
}

export default function SupplierAnalysisPage() {
    const visibility = usePageVisibility({ actions: false, kpi: false, filters: false });
    const [filters, setFilters] = useState({ exercice: currentExercice(), mois: '', supplier_id: '' });
    const [suppliers, setSuppliers] = useState([]);
    const [data, setData] = useState(emptyData);
    const [meta, setMeta] = useState({ has_tva: false });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const requestRef = useRef(0);

    const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
    const months = useMemo(() => monthOptionsForExercice(filters.exercice), [filters.exercice]);

    useEffect(() => {
        api.get('/suppliers', { params: { all: 1 } })
            .then((r) => setSuppliers(r.data.data ?? []))
            .catch(() => setSuppliers([]));
    }, []);

    const load = useCallback(() => {
        const token = ++requestRef.current;
        setLoading(true);
        setError('');
        const params = { exercice: filters.exercice };
        if (filters.mois) params.mois = filters.mois;
        if (filters.supplier_id) params.supplier_id = filters.supplier_id;
        api.get('/supplier-analysis', { params })
            .then((r) => {
                if (token !== requestRef.current) return;
                setData({ ...emptyData, ...(r.data.data ?? {}) });
                setMeta(r.data.meta ?? { has_tva: false });
            })
            .catch(() => {
                if (token !== requestRef.current) return;
                setData(emptyData);
                setError('Impossible de charger l\'analyse.');
            })
            .finally(() => {
                if (token === requestRef.current) setLoading(false);
            });
    }, [filters]);

    useEffect(() => { load(); }, [load]);

    const onExerciceChange = (exercice) => setFilters((f) => ({ ...f, exercice, mois: '' }));

    const showNet = !!meta.has_tva;
    const kpi = data.kpi;
    const repByKey = useMemo(() => Object.fromEntries((data.repartition || []).map((r) => [r.key, r])), [data.repartition]);
    const periodLabel = filters.mois
        ? (months.find((m) => m.value === filters.mois)?.label || filters.mois)
        : `Exercice ${filters.exercice}`;
    const supplierName = suppliers.find((s) => String(s.id) === String(filters.supplier_id))?.name || 'Tous les fournisseurs';

    const print = (asPdf = false) => {
        const html = buildPrintHtml({ data, meta, supplierName, periodLabel });
        const options = { title: 'Analyse financière fournisseurs', filename: `analyse-fournisseurs-${filters.mois || filters.exercice}` };
        if (asPdf) {
            downloadPdf(html, options).catch(() => window.alert('Impossible de générer le PDF.'));
        } else {
            openPrintPreview(html, options);
        }
    };

    const donutItems = (data.repartition || []).map((r) => ({
        label: REPARTITION_META[r.key]?.label || r.label,
        value: r.ttc,
        color: REPARTITION_META[r.key]?.color || '#94a3b8',
    }));

    const monthly = data.monthly || [];
    const monthlyDatasets = ['paye', 'inst', 'report', 'imp', 'deva', 'surplus'].map((k) => ({
        label: REPARTITION_META[k].label,
        color: REPARTITION_META[k].color,
        data: monthly.map((m) => m[k]),
    }));
    const monthlyEmpty = !monthly.some((m) => ['paye', 'inst', 'report', 'imp', 'deva', 'surplus'].some((k) => m[k]));

    const surplusSuppliers = (data.suppliers || []).filter((s) => s.surplus > 0.009).slice(0, 8);
    const surplusDonut = [
        { label: 'Crédit disponible', value: data.surplus.credit, color: STATUS_COLORS.credit },
        { label: 'Remboursement attendu', value: data.surplus.attendu, color: STATUS_COLORS.attendu },
        { label: 'Remboursement reçu', value: data.surplus.recu, color: STATUS_COLORS.recu },
    ];

    const ind = data.indicateurs || {};
    const al = data.alertes || {};
    const rows = data.suppliers || [];

    return (
        <div className="flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-4 pb-4">
            <PageVisibilityHeader
                title="Analyse financière — Fournisseurs"
                subtitle="Commandes, règlements par statut et suivi des surplus"
                visibility={visibility}
            >
                {visibility.canImprimer && (
                    <>
                        <button type="button" onClick={() => print(false)} className="btn-secondary text-xs px-3 inline-flex items-center gap-1.5" title="Imprimer">
                            <Printer className="w-3.5 h-3.5" /> Imprimer
                        </button>
                        <button type="button" onClick={() => print(true)} className="btn-secondary text-xs px-3 inline-flex items-center gap-1.5" title="Télécharger en PDF">
                            <FileText className="w-3.5 h-3.5" /> PDF
                        </button>
                    </>
                )}
            </PageVisibilityHeader>

            <div className="glass-card p-3 sm:p-4 shadow-card border border-slate-200/60 dark:border-slate-700/60">
                <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_1.4fr_auto] gap-2.5 items-end">
                    <FilterField label="Exercice">
                        <ExercicePills value={filters.exercice} onChange={onExerciceChange} tone="dark" />
                    </FilterField>
                    <FilterField label="Mois">
                        <select value={filters.mois} onChange={(e) => setFilter('mois', e.target.value)} className={inputClass}>
                            {months.map((m) => <option key={m.value || 'all'} value={m.value}>{m.label}</option>)}
                        </select>
                    </FilterField>
                    <FilterField label="Fournisseur">
                        <select value={filters.supplier_id} onChange={(e) => setFilter('supplier_id', e.target.value)} className={inputClass}>
                            <option value="">Tous les fournisseurs</option>
                            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </FilterField>
                    <button type="button" onClick={load} disabled={loading} className="btn-secondary text-xs h-[34px] px-4 inline-flex items-center gap-1.5">
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Actualiser
                    </button>
                </div>
                {!showNet && !loading ? (
                    <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        Aucune TVA saisie sur les bons de cette période : le Net (HT) est identique au TTC et n&apos;est donc pas affiché.
                    </p>
                ) : null}
            </div>

            {error ? <p className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-300">{error}</p> : null}

            <div className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
                <KpiTile label="Commandes TTC" value={kpi.commandes_ttc} tone="navy" icon={Receipt} sub={showNet ? `Net ${fmt(kpi.commandes_ht)}` : null} />
                <KpiTile label="Règlements TTC" value={kpi.reglements_ttc} tone="green" icon={Wallet} sub={showNet ? `Net ${fmt(kpi.reglements_net)} (hors surplus)` : null} />
                <KpiTile label="Reste à payer" value={kpi.reste_a_payer} tone={kpi.reste_a_payer > 0.009 ? 'red' : 'green'} icon={Scale} sub={`Couverture ${fmtPct(ind.taux_couverture)}`} />
                <KpiTile label="Payés" value={repByKey.paye?.ttc} tone="green" icon={BadgeCheck} sub={fmtPct(repByKey.paye?.pct)} sub2={showNet ? `Net ${fmt(repByKey.paye?.net)}` : null} />
                <KpiTile label="En instance" value={repByKey.inst?.ttc} tone="amber" icon={Clock} sub={fmtPct(repByKey.inst?.pct)} sub2={showNet ? `Net ${fmt(repByKey.inst?.net)}` : null} />
                <KpiTile label="Reportés" value={repByKey.report?.ttc} tone="blue" icon={Repeat} sub={fmtPct(repByKey.report?.pct)} sub2={showNet ? `Net ${fmt(repByKey.report?.net)}` : null} />
                <KpiTile label="Impayés" value={repByKey.imp?.ttc} tone="red" icon={Ban} sub={fmtPct(repByKey.imp?.pct)} sub2={showNet ? `Net ${fmt(repByKey.imp?.net)}` : null} />
                <KpiTile label="Dévalidés" value={repByKey.deva?.ttc} tone="slate" icon={AlertTriangle} sub={fmtPct(repByKey.deva?.pct)} sub2={showNet ? `Net ${fmt(repByKey.deva?.net)}` : null} />
                <KpiTile label="Surplus" value={data.surplus.total} tone="violet" icon={Coins} sub={fmtPct(repByKey.surplus?.pct)} />
                <KpiTile label="Reste à récupérer" value={data.surplus.attendu} tone="orange" icon={Repeat} sub={`Reçu ${fmt(data.surplus.recu)}`} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Panel title="Répartition des règlements" icon={PieChart}>
                    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,240px)_1fr] gap-4 items-center">
                        <DonutChart items={donutItems} centerTop="Règlements" centerBottom={fmt(kpi.reglements_ttc)} />
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="text-slate-500 dark:text-slate-400">
                                    <th className="text-left py-1 font-bold uppercase text-[10px]">Catégorie</th>
                                    <th className="text-right py-1 font-bold uppercase text-[10px]">TTC</th>
                                    {showNet && <th className="text-right py-1 font-bold uppercase text-[10px]">Net</th>}
                                    <th className="text-right py-1 font-bold uppercase text-[10px]">%</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data.repartition || []).map((r) => (
                                    <tr key={r.key} className="border-t border-slate-100 dark:border-slate-800">
                                        <td className="py-1.5">
                                            <span className="inline-block w-2.5 h-2.5 rounded-sm mr-2 align-middle" style={{ background: REPARTITION_META[r.key]?.color }} />
                                            {REPARTITION_META[r.key]?.label || r.label}
                                        </td>
                                        <td className="py-1.5 text-right tabular-nums font-semibold">{fmt(r.ttc)}</td>
                                        {showNet && <td className="py-1.5 text-right tabular-nums text-slate-500">{r.net === null ? '—' : fmt(r.net)}</td>}
                                        <td className="py-1.5 text-right tabular-nums text-slate-500">{fmtPct(r.pct)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Panel>

                <Panel title="Analyse des surplus fournisseurs" icon={Coins}>
                    <div className="grid grid-cols-2 gap-2.5">
                        <KpiTile label="Surplus total" value={data.surplus.total} tone="violet" icon={Coins} />
                        <KpiTile label="Crédits disponibles" value={data.surplus.credit} tone="green" sub={fmtPct(data.surplus.pct_credit)} />
                        <KpiTile label="Remboursements attendus" value={data.surplus.attendu} tone="orange" sub={fmtPct(data.surplus.pct_attendu)} />
                        <KpiTile label="Remboursements reçus" value={data.surplus.recu} tone="blue" sub={fmtPct(data.surplus.pct_recu)} />
                    </div>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-[minmax(0,180px)_1fr] gap-3 items-center">
                        <DonutChart items={surplusDonut} centerTop="Surplus" centerBottom={fmt(data.surplus.total)} height={170} />
                        <ul className="space-y-1.5 text-xs">
                            {surplusDonut.map((s) => (
                                <li key={s.label} className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                                    <span><span className="inline-block w-2.5 h-2.5 rounded-sm mr-2 align-middle" style={{ background: s.color }} />{s.label}</span>
                                    <strong className="tabular-nums">{fmt(s.value)}</strong>
                                </li>
                            ))}
                            <li className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                                Surplus = part d&apos;un règlement (Inst / Payé) non affectée à un bon. Montants TTC.
                            </li>
                        </ul>
                    </div>
                </Panel>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Panel title={`Évolution mensuelle des règlements — ${filters.exercice}`} icon={BarChart3}>
                    <BarsChart labels={monthly.map((m) => m.label)} datasets={monthlyDatasets} stacked empty={monthlyEmpty && !loading} />
                </Panel>
                <Panel title="Surplus par fournisseur (TTC)" icon={BarChart3}>
                    <BarsChart
                        labels={surplusSuppliers.map((s) => s.fournisseur)}
                        datasets={[
                            { label: 'Crédit disponible', color: STATUS_COLORS.credit, data: surplusSuppliers.map((s) => s.credit) },
                            { label: 'À récupérer', color: STATUS_COLORS.attendu, data: surplusSuppliers.map((s) => s.attendu) },
                            { label: 'Reçu', color: STATUS_COLORS.recu, data: surplusSuppliers.map((s) => s.recu) },
                        ]}
                        empty={!surplusSuppliers.length && !loading}
                    />
                </Panel>
            </div>

            <Panel title="Situation détaillée par fournisseur" icon={Scale} bodyClass="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full text-xs min-w-[980px]">
                        <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                {['Fournisseur', 'Commandes', 'Payé', 'Instance', 'Reporté', 'Impayé', 'Dévalidé', 'Surplus', 'Crédit', 'À récupérer', 'Reste à payer'].map((h) => (
                                    <th key={h} className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-center whitespace-nowrap">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {rows.length ? rows.map((s) => (
                                <tr key={s.supplier_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="px-3 py-2 font-semibold text-slate-800 dark:text-white whitespace-nowrap">{s.fournisseur}</td>
                                    <Cell value={s.commandes_ttc} net={s.commandes_ht} showNet={showNet} className="font-semibold text-brand-navy dark:text-blue-300" />
                                    <Cell value={s.paye} net={s.net_paye} showNet={showNet} className="text-emerald-600 dark:text-emerald-400" />
                                    <Cell value={s.inst} net={s.net_inst} showNet={showNet} className="text-amber-600 dark:text-amber-400" />
                                    <Cell value={s.report} net={s.net_report} showNet={showNet} className="text-blue-600 dark:text-blue-400" />
                                    <Cell value={s.imp} net={s.net_imp} showNet={showNet} className="text-red-600 dark:text-red-400" />
                                    <Cell value={s.deva} net={s.net_deva} showNet={showNet} className="text-slate-500" />
                                    <Cell value={s.surplus} className="font-semibold text-violet-600 dark:text-violet-400" />
                                    <Cell value={s.credit} className="text-emerald-600 dark:text-emerald-400" />
                                    <Cell value={s.attendu} className="text-orange-600 dark:text-orange-400" />
                                    <td className={`px-3 py-2 text-center tabular-nums font-bold ${s.reste_a_payer > 0.009 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                        {fmt(s.reste_a_payer)}
                                    </td>
                                </tr>
                            )) : (
                                <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-400">{loading ? 'Chargement…' : 'Aucune donnée sur cette période'}</td></tr>
                            )}
                        </tbody>
                        {rows.length > 0 && (
                            <tfoot>
                                <tr className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-100">
                                    <td className="px-3 py-2.5 uppercase text-[10px] tracking-wider">Total</td>
                                    {['commandes_ttc', 'paye', 'inst', 'report', 'imp', 'deva', 'surplus', 'credit', 'attendu', 'reste_a_payer'].map((k) => (
                                        <td key={k} className="px-3 py-2.5 text-center tabular-nums">{fmt(sumBy(rows, k))}</td>
                                    ))}
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
                <p className="px-4 py-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                    Reste à payer = commandes − (payés + en instance + surplus), comme dans la Balance fournisseur. Les statuts Reporté, Impayé et Dévalidé ne réduisent pas le reste à payer.
                </p>
            </Panel>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Panel title="Principaux indicateurs" icon={BarChart3}>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        <KpiTile label="Taux payé" value={ind.taux_paye} suffix="%" tone="green" />
                        <KpiTile label="Taux instance" value={ind.taux_instance} suffix="%" tone="amber" />
                        <KpiTile label="Taux impayé / reporté" value={ind.taux_impaye} suffix="%" tone="red" />
                        <KpiTile label="Taux dévalidé" value={ind.taux_deva} suffix="%" tone="slate" />
                        <KpiTile label="Taux surplus" value={ind.taux_surplus} suffix="%" tone="violet" />
                        <KpiTile label="Couverture des commandes" value={ind.taux_couverture} suffix="%" tone="navy" />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        Les taux sont calculés sur le total des règlements (somme = 100 %). La couverture = (payés + instance + surplus) / commandes.
                    </p>
                </Panel>

                <Panel title="Surplus à surveiller (tous exercices)" icon={AlertTriangle} bodyClass="p-0">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider">Alerte</th>
                                <th className="px-3 py-2 text-center text-[10px] font-bold uppercase tracking-wider">Nombre</th>
                                <th className="px-3 py-2 text-right text-[10px] font-bold uppercase tracking-wider">Montant TTC</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {[
                                ['Crédits > 30 jours', al.credit_30, 'text-amber-600 dark:text-amber-400'],
                                ['Crédits > 90 jours', al.credit_90, 'text-red-600 dark:text-red-400'],
                                ['Remboursements en attente', al.remboursements_attente, 'text-orange-600 dark:text-orange-400'],
                                ['Surplus non affectés', al.non_affectes, 'text-violet-600 dark:text-violet-400'],
                            ].map(([label, a, tone]) => (
                                <tr key={label}>
                                    <td className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-200">
                                        <AlertTriangle className={`inline w-3.5 h-3.5 mr-2 ${tone}`} />{label}
                                    </td>
                                    <td className="px-3 py-2.5 text-center tabular-nums font-bold">{a?.count ?? 0}</td>
                                    <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{fmt(a?.montant)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>
            </div>

            <SurplusTracker
                supplierId={filters.supplier_id}
                exercice={filters.exercice}
                mois={filters.mois}
                canSaisir={visibility.canSaisir}
                onChanged={load}
            />
        </div>
    );
}
