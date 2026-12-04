import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, FileText, PieChart, Printer, RefreshCw, Scale, ShoppingCart, TrendingUp, Wallet } from 'lucide-react';
import api from '../lib/api';
import { downloadPdf, openPrintPreview } from '../lib/printDocument';
import { PageVisibilityHeader, usePageVisibility } from '../components/PageVisibility';
import ExercicePills, { currentExercice, monthOptionsForExercice } from '../components/ExercicePills';
import {
    BarsChart, DonutChart, FilterField, KpiTile, Panel, fmt, fmtPct, inputClass,
} from '../components/analysis/AnalysisParts';

const CHARGE_COLORS = ['#1e3a5f', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#64748b'];

const emptyData = { lignes: [], monthly: [], charges_detail: [] };

function buildPrintHtml({ lignes, meta, periodLabel }) {
    const showNet = meta.has_tva;
    const rows = lignes.map((l) => `<tr>
<td>${l.label}</td><td style="text-align:right">${fmt(l.ttc)}</td>
${showNet ? `<td style="text-align:right">${fmt(l.ht)}</td>` : ''}
<td style="text-align:right">${fmtPct(showNet ? l.taux_ht : l.taux_ttc)}</td></tr>`).join('');

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Rentabilité</title>
<style>
body{font-family:Arial,sans-serif;padding:24px;color:#1e293b;font-size:12px}
h1{color:#1e3a5f;margin:0 0 2px;font-size:20px} .sub{color:#64748b;margin-bottom:14px}
table{width:100%;border-collapse:collapse} th,td{border:1px solid #e2e8f0;padding:7px 9px;font-size:12px}
th{background:#f1f5f9;text-align:left} .note{margin-top:12px;color:#64748b;font-size:11px}
</style></head><body>
<h1>BATIXPERT — Rentabilité</h1>
<p class="sub">${periodLabel} · Édité le ${new Date().toLocaleDateString('fr-FR')}</p>
<table><tr><th>Indicateur</th><th style="text-align:right">Montant TTC</th>${showNet ? '<th style="text-align:right">Net (HT)</th>' : ''}<th style="text-align:right">% du CA</th></tr>${rows}</table>
<p class="note">Charges : montant saisi, sans distinction HT / TTC.</p>
</body></html>`;
}

export default function ProfitabilityPage() {
    const visibility = usePageVisibility({ actions: false, kpi: false, filters: false });
    const [filters, setFilters] = useState({ exercice: currentExercice(), mois: '' });
    const [data, setData] = useState(emptyData);
    const [meta, setMeta] = useState({ has_tva: false });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const requestRef = useRef(0);

    const months = useMemo(() => monthOptionsForExercice(filters.exercice), [filters.exercice]);

    const load = useCallback(() => {
        const token = ++requestRef.current;
        setLoading(true);
        setError('');
        const params = { exercice: filters.exercice };
        if (filters.mois) params.mois = filters.mois;
        api.get('/profitability', { params })
            .then((r) => {
                if (token !== requestRef.current) return;
                setData({ ...emptyData, ...(r.data.data ?? {}) });
                setMeta(r.data.meta ?? { has_tva: false });
            })
            .catch(() => {
                if (token !== requestRef.current) return;
                setData(emptyData);
                setError('Impossible de charger la rentabilité.');
            })
            .finally(() => {
                if (token === requestRef.current) setLoading(false);
            });
    }, [filters]);

    useEffect(() => { load(); }, [load]);

    const showNet = !!meta.has_tva;
    const byKey = useMemo(() => Object.fromEntries((data.lignes || []).map((l) => [l.key, l])), [data.lignes]);
    const rate = (l) => (showNet ? l?.taux_ht : l?.taux_ttc);
    const periodLabel = filters.mois
        ? (months.find((m) => m.value === filters.mois)?.label || filters.mois)
        : `Exercice ${filters.exercice}`;

    const resultat = byKey.resultat?.ttc ?? 0;
    const monthly = data.monthly || [];
    const monthlyEmpty = !monthly.some((m) => m.ca || m.achats || m.charges);

    const chargesItems = (data.charges_detail || []).map((c, i) => ({
        label: c.designation,
        value: c.montant,
        color: CHARGE_COLORS[i % CHARGE_COLORS.length],
    }));

    const print = (asPdf = false) => {
        const html = buildPrintHtml({ lignes: data.lignes || [], meta, periodLabel });
        const options = { title: 'Rentabilité', filename: `rentabilite-${filters.mois || filters.exercice}` };
        if (asPdf) {
            downloadPdf(html, options).catch(() => window.alert('Impossible de générer le PDF.'));
        } else {
            openPrintPreview(html, options);
        }
    };

    return (
        <div className="flex flex-col flex-1 min-h-0 h-full overflow-y-auto overscroll-contain gap-4 pb-4">
            <PageVisibilityHeader
                title="Rentabilité"
                subtitle="Chiffre d'affaires, achats, charges et résultat"
                visibility={visibility}
            >
                {visibility.canImprimer && (
                    <>
                        <button type="button" onClick={() => print(false)} className="btn-secondary text-xs px-3 inline-flex items-center gap-1.5">
                            <Printer className="w-3.5 h-3.5" /> Imprimer
                        </button>
                        <button type="button" onClick={() => print(true)} className="btn-secondary text-xs px-3 inline-flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" /> PDF
                        </button>
                    </>
                )}
            </PageVisibilityHeader>

            <div className="glass-card p-3 sm:p-4 shadow-card border border-slate-200/60 dark:border-slate-700/60">
                <div className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,260px)_auto] gap-2.5 items-end">
                    <FilterField label="Exercice">
                        <ExercicePills value={filters.exercice} onChange={(exercice) => setFilters({ exercice, mois: '' })} tone="dark" />
                    </FilterField>
                    <FilterField label="Mois">
                        <select value={filters.mois} onChange={(e) => setFilters((f) => ({ ...f, mois: e.target.value }))} className={inputClass}>
                            {months.map((m) => <option key={m.value || 'all'} value={m.value}>{m.label}</option>)}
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

            <div className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
                <KpiTile label="Chiffre d'affaires" value={byKey.ca?.ttc} tone="navy" icon={TrendingUp} sub={showNet ? `Net ${fmt(byKey.ca?.ht)}` : null} />
                <KpiTile label="Achats" value={byKey.achats?.ttc} tone="amber" icon={ShoppingCart} sub={fmtPct(byKey.achats?.taux_ttc)} />
                <KpiTile label="Charges" value={byKey.charges?.ttc} tone="orange" icon={Wallet} sub={fmtPct(byKey.charges?.taux_ttc)} />
                <KpiTile label="Marge brute" value={byKey.marge_brute?.ttc} tone={(byKey.marge_brute?.ttc ?? 0) >= 0 ? 'green' : 'red'} icon={Scale} sub={fmtPct(byKey.marge_brute?.taux_ttc)} />
                <KpiTile label="Résultat" value={resultat} tone={resultat >= 0 ? 'green' : 'red'} icon={BarChart3} sub={showNet ? `Net ${fmt(byKey.resultat?.ht)}` : null} />
                <KpiTile label="Marge nette" value={byKey.resultat?.taux_ttc ?? 0} suffix="%" tone={resultat >= 0 ? 'green' : 'red'} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-4">
                <Panel title={`Évolution mensuelle — ${filters.exercice}`} icon={BarChart3}>
                    <BarsChart
                        labels={monthly.map((m) => m.label)}
                        datasets={[
                            { label: 'Chiffre d\'affaires', color: '#1e3a5f', data: monthly.map((m) => m.ca) },
                            { label: 'Achats', color: '#f59e0b', data: monthly.map((m) => m.achats) },
                            { label: 'Charges', color: '#f97316', data: monthly.map((m) => m.charges) },
                            { label: 'Résultat', color: '#16a34a', type: 'line', data: monthly.map((m) => m.resultat) },
                        ]}
                        empty={monthlyEmpty && !loading}
                        height={300}
                    />
                </Panel>

                <Panel title="Charges par désignation" icon={PieChart}>
                    <DonutChart items={chargesItems} centerTop="Charges" centerBottom={fmt(byKey.charges?.ttc)} height={190} />
                    <ul className="mt-3 space-y-1.5 text-xs">
                        {chargesItems.length ? chargesItems.map((c) => (
                            <li key={c.label} className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                                <span className="truncate"><span className="inline-block w-2.5 h-2.5 rounded-sm mr-2 align-middle" style={{ background: c.color }} />{c.label}</span>
                                <strong className="tabular-nums shrink-0">{fmt(c.value)}</strong>
                            </li>
                        )) : <li className="text-slate-400 text-center py-2">Aucune charge sur cette période</li>}
                    </ul>
                </Panel>
            </div>

            <Panel title="Analyse des charges et rentabilité" icon={Scale} bodyClass="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[520px]">
                        <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider">Indicateur</th>
                                <th className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider">Montant TTC</th>
                                {showNet && <th className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider">Net (HT)</th>}
                                <th className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider">% du CA</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {(data.lignes || []).map((l) => {
                                const strong = ['marge_brute', 'resultat', 'ca'].includes(l.key);
                                const negative = l.ttc < 0;
                                return (
                                    <tr key={l.key} className={strong ? 'bg-slate-50 dark:bg-slate-800/40 font-bold' : ''}>
                                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-100">{l.label}</td>
                                        <td className={`px-4 py-2.5 text-right tabular-nums ${negative ? 'text-red-600 dark:text-red-400' : ''}`}>{fmt(l.ttc)}</td>
                                        {showNet && <td className={`px-4 py-2.5 text-right tabular-nums ${l.ht < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>{fmt(l.ht)}</td>}
                                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">{fmtPct(rate(l))}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="px-4 py-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                    Résultat = chiffre d&apos;affaires (bons de vente) − achats (bons d&apos;achat) − charges. Les bons annulés sont exclus.
                    Les charges sont retranchées telles que saisies, sans distinction HT / TTC.
                </p>
            </Panel>
        </div>
    );
}
