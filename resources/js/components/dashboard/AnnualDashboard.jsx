import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Activity, ArrowRightLeft, BadgeCheck, Banknote, BarChart3, CalendarClock, CircleCheck, CircleX, Coins, Crown, Gauge, Info,
    Landmark, Package, PieChart, PiggyBank, Receipt, RefreshCw, ShoppingCart, TrendingDown, TrendingUp, Truck,
    TriangleAlert, Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import ExercicePills, { currentExercice, monthOptionsForExercice } from '../ExercicePills';
import {
    BarsChart, DonutChart, FilterField, Panel, STATUS_COLORS, fmt, fmtPct, inputClass,
} from '../analysis/AnalysisParts';

const COLORS = { achats: '#2563eb', ventes: '#16a34a', surplus: '#f97316' };
const INTERACTION_COLORS = {
    visits: '#0ea5e9',
    contact: '#f97316',
    espace_pro: '#8b5cf6',
    prospects: '#10b981',
};

function siteStatsRange(exercice, mois) {
    if (mois) {
        const [y, m] = String(mois).split('-').map(Number);
        const last = new Date(y, m, 0).getDate();
        return {
            from: `${mois}-01`,
            to: `${mois}-${String(last).padStart(2, '0')}`,
        };
    }
    const y = Number(exercice) || new Date().getFullYear();
    const now = new Date();
    const to = y === now.getFullYear()
        ? `${y}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
        : `${y}-12-31`;
    return { from: `${y}-01-01`, to };
}
const SUPPLIER_LINE_COLORS = ['#2563eb', '#f97316', '#16a34a'];

const REPARTITION_META = {
    paye: { label: 'Payés / Soldés', color: STATUS_COLORS.paye },
    inst: { label: 'En instance', color: STATUS_COLORS.inst },
    report: { label: 'Reportés', color: STATUS_COLORS.report },
    imp: { label: 'Impayés', color: STATUS_COLORS.imp },
    deva: { label: 'Dévalidés', color: STATUS_COLORS.deva },
    surplus: { label: 'Reliquat (surplus)', color: STATUS_COLORS.surplus },
};

const emptyData = {
    cards: {
        achats: { value: 0, delta_pct: null }, ventes: { value: 0, delta_pct: null },
        solde_frns: { value: 0, delta_pct: null }, solde_clt: { value: 0, delta_pct: null },
        marge: { value: 0, delta_pct: null }, surplus: { value: 0, delta_pct: null },
    },
    monthly: [],
    repartition: [],
    reglements_total: 0,
    solde_fournisseurs: { labels: [], series: [] },
    top: { article: null, fournisseur: null, client: null },
    indicateurs: {},
    reliquat: { total: 0, recu: 0, reste: 0, credit: 0, attendu: 0 },
    resume: {},
};

const money0 = (v) => (Number(v) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 0 });
const signedPct = (v) => `${v > 0 ? '+' : ''}${(Number(v) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

const CARD_TONES = {
    blue: 'bg-gradient-to-br from-blue-100 via-blue-50 to-white border-blue-200 text-blue-700 dark:from-blue-900/50 dark:via-blue-950/50 dark:to-slate-900 dark:border-blue-800/60 dark:text-blue-300',
    green: 'bg-gradient-to-br from-emerald-100 via-emerald-50 to-white border-emerald-200 text-emerald-700 dark:from-emerald-900/50 dark:via-emerald-950/50 dark:to-slate-900 dark:border-emerald-800/60 dark:text-emerald-300',
    violet: 'bg-gradient-to-br from-violet-100 via-violet-50 to-white border-violet-200 text-violet-700 dark:from-violet-900/50 dark:via-violet-950/50 dark:to-slate-900 dark:border-violet-800/60 dark:text-violet-300',
    orange: 'bg-gradient-to-br from-orange-100 via-orange-50 to-white border-orange-200 text-orange-700 dark:from-orange-900/50 dark:via-orange-950/50 dark:to-slate-900 dark:border-orange-800/60 dark:text-orange-300',
    red: 'bg-gradient-to-br from-red-100 via-red-50 to-white border-red-200 text-red-700 dark:from-red-900/50 dark:via-red-950/50 dark:to-slate-900 dark:border-red-800/60 dark:text-red-300',
    yellow: 'bg-gradient-to-br from-yellow-100 via-amber-50 to-white border-yellow-300 text-yellow-700 dark:from-yellow-900/40 dark:via-amber-950/50 dark:to-slate-900 dark:border-yellow-700/60 dark:text-yellow-300',
    sky: 'bg-gradient-to-br from-sky-100 via-sky-50 to-white border-sky-200 text-sky-700 dark:from-sky-900/50 dark:via-sky-950/50 dark:to-slate-900 dark:border-sky-800/60 dark:text-sky-300',
};

/** goodWhenUp=false : une hausse est défavorable (ex. surplus payé en trop). */
function BigCard({ label, sub, value, deltaPct, prevLabel, tone, icon: Icon, goodWhenUp = true, cumul, help, unit = 'DH', cumulUnit = 'DH', to = null, showDelta = true, showCumul = true }) {
    const hasDelta = deltaPct !== null && deltaPct !== undefined;
    const good = hasDelta ? (deltaPct >= 0) === goodWhenUp : true;
    const Arrow = deltaPct >= 0 ? TrendingUp : TrendingDown;
    const hasCumul = cumul !== null && cumul !== undefined;
    const body = (
        <div className={`min-w-0 h-full rounded-2xl border px-4 py-3 shadow-sm flex flex-col ${CARD_TONES[tone]} ${to ? 'hover:ring-2 hover:ring-sky-400/40 transition-shadow' : ''}`}>
            <div className="flex items-start gap-3 flex-1">
                <span className="shrink-0 rounded-xl bg-white/70 dark:bg-slate-900/50 p-2.5 shadow-sm">
                    <Icon className="w-6 h-6" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1 flex flex-col">
                    <p className="flex items-center gap-1 text-[13px] font-bold leading-tight text-slate-800 dark:text-slate-100">
                        {label}
                        {help ? (
                            <span
                                className="inline-flex cursor-help text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                title={help}
                                aria-label={help}
                                role="img"
                            >
                                <Info className="w-3.5 h-3.5" strokeWidth={2.2} />
                            </span>
                        ) : null}
                    </p>
                    {sub ? <p className="text-[10px] font-medium leading-tight text-slate-500 dark:text-slate-400">{sub}</p> : <p className="text-[10px] font-medium leading-tight text-transparent select-none">—</p>}
                    <p className="mt-1 text-xl sm:text-2xl font-extrabold tabular-nums leading-tight text-slate-900 dark:text-white truncate">
                        {money0(value)}{unit ? <> <span className="text-sm font-bold">{unit}</span></> : null}
                    </p>
                    {showDelta ? (
                        <p className={`mt-0.5 text-[11px] font-bold tabular-nums inline-flex items-center gap-1 ${
                            !hasDelta ? 'text-slate-400' : good ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                        }`}
                        >
                            {hasDelta ? <Arrow className="w-3.5 h-3.5" /> : null}
                            {hasDelta ? signedPct(deltaPct) : '—'} <span className="font-semibold text-slate-500 dark:text-slate-400">vs {prevLabel}</span>
                        </p>
                    ) : null}
                    {showCumul ? (
                        <p
                            className="mt-auto pt-1.5 border-t border-red-300/60 dark:border-red-800/60 text-[12.5px] font-bold text-red-600 dark:text-red-400 tabular-nums"
                            title="Cumul depuis le début jusqu'à la fin de la période."
                        >
                            Cumul depuis le début :{' '}
                            <span className="font-extrabold">
                                {hasCumul ? money0(cumul) : '—'}
                                {hasCumul && cumulUnit ? ` ${cumulUnit}` : ''}
                            </span>
                        </p>
                    ) : null}
                </div>
            </div>
        </div>
    );
    if (to) {
        return <Link to={to} className="block min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-2xl">{body}</Link>;
    }
    return body;
}

function CountLegend({ items }) {
    return (
        <ul className="w-full space-y-0.5 text-[11px] min-w-0">
            {items.map((r) => (
                <li key={r.key} className="flex items-center justify-between gap-1.5 border-b border-slate-100 dark:border-slate-800 py-0.5 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0">
                        <span className="inline-block w-2 h-2 rounded-sm shrink-0" style={{ background: r.color }} />
                        <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{r.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums font-bold text-slate-800 dark:text-white">{money0(r.value)}</span>
                </li>
            ))}
        </ul>
    );
}

const TILE_TONES = {
    green: 'bg-gradient-to-br from-emerald-50 via-white to-emerald-100 border-emerald-200 text-emerald-600 dark:from-emerald-950/60 dark:via-slate-900 dark:to-emerald-900/40 dark:border-emerald-800/60 dark:text-emerald-400',
    red: 'bg-gradient-to-br from-red-50 via-white to-red-100 border-red-200 text-red-600 dark:from-red-950/60 dark:via-slate-900 dark:to-red-900/40 dark:border-red-800/60 dark:text-red-400',
    blue: 'bg-gradient-to-br from-blue-50 via-white to-blue-100 border-blue-200 text-blue-600 dark:from-blue-950/60 dark:via-slate-900 dark:to-blue-900/40 dark:border-blue-800/60 dark:text-blue-400',
    slate: 'bg-gradient-to-br from-slate-100 via-white to-slate-200 border-slate-300 text-slate-600 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-700/60 dark:border-slate-600 dark:text-slate-300',
    violet: 'bg-gradient-to-br from-violet-50 via-white to-violet-100 border-violet-200 text-violet-600 dark:from-violet-950/60 dark:via-slate-900 dark:to-violet-900/40 dark:border-violet-800/60 dark:text-violet-400',
    orange: 'bg-gradient-to-br from-orange-50 via-white to-orange-100 border-orange-200 text-orange-600 dark:from-orange-950/60 dark:via-slate-900 dark:to-orange-900/40 dark:border-orange-800/60 dark:text-orange-400',
    amber: 'bg-gradient-to-br from-amber-50 via-white to-amber-100 border-amber-200 text-amber-600 dark:from-amber-950/60 dark:via-slate-900 dark:to-amber-900/40 dark:border-amber-800/60 dark:text-amber-400',
};

/** Tuiles d'indicateurs : fond dégradé doux, pastille d'icône dégradée, valeur dans la teinte foncée. */
const INDICATOR_TONES = {
    green: {
        box: 'from-emerald-50 via-white to-emerald-100 border-emerald-200 dark:from-emerald-950/60 dark:via-slate-900 dark:to-emerald-900/40 dark:border-emerald-800/60',
        chip: 'from-emerald-500 to-emerald-700',
        value: 'text-emerald-700 dark:text-emerald-300',
    },
    blue: {
        box: 'from-blue-50 via-white to-blue-100 border-blue-200 dark:from-blue-950/60 dark:via-slate-900 dark:to-blue-900/40 dark:border-blue-800/60',
        chip: 'from-blue-500 to-blue-800',
        value: 'text-blue-800 dark:text-blue-300',
    },
    violet: {
        box: 'from-violet-50 via-white to-violet-100 border-violet-200 dark:from-violet-950/60 dark:via-slate-900 dark:to-violet-900/40 dark:border-violet-800/60',
        chip: 'from-violet-500 to-violet-700',
        value: 'text-violet-700 dark:text-violet-300',
    },
    slate: {
        box: 'from-slate-100 via-white to-slate-200 border-slate-300 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-700/60 dark:border-slate-600',
        chip: 'from-slate-500 to-slate-700',
        value: 'text-slate-700 dark:text-slate-200',
    },
    red: {
        box: 'from-red-50 via-white to-red-100 border-red-200 dark:from-red-950/60 dark:via-slate-900 dark:to-red-900/40 dark:border-red-800/60',
        chip: 'from-red-500 to-red-700',
        value: 'text-red-700 dark:text-red-300',
    },
    amber: {
        box: 'from-amber-50 via-white to-amber-100 border-amber-200 dark:from-amber-950/60 dark:via-slate-900 dark:to-amber-900/40 dark:border-amber-800/60',
        chip: 'from-amber-400 to-amber-600',
        value: 'text-amber-700 dark:text-amber-300',
    },
    orange: {
        box: 'from-orange-50 via-white to-orange-100 border-orange-200 dark:from-orange-950/60 dark:via-slate-900 dark:to-orange-900/40 dark:border-orange-800/60',
        chip: 'from-orange-400 to-orange-600',
        value: 'text-orange-700 dark:text-orange-300',
    },
};

function IndicatorTile({ label, value, tone, icon: Icon, help }) {
    const t = INDICATOR_TONES[tone] || INDICATOR_TONES.slate;
    return (
        <div
            className={`min-w-0 rounded-xl border bg-gradient-to-br px-2 py-3 text-center flex flex-col items-center justify-center gap-2 shadow-sm ${t.box}`}
            title={help}
        >
            <span className={`rounded-full bg-gradient-to-br p-2 text-white shadow-md ring-2 ring-white/70 dark:ring-slate-900/60 ${t.chip}`}>
                <Icon className="w-5 h-5 shrink-0" strokeWidth={2.2} />
            </span>
            <p className="text-xs font-bold leading-tight text-slate-600 dark:text-slate-300">{label}</p>
            <p className={`text-xl font-extrabold tabular-nums leading-tight whitespace-nowrap ${t.value}`}>{value}</p>
        </div>
    );
}

function TopTile({ icon: Icon, caption, tone, children }) {
    return (
        <div className={`min-w-0 rounded-xl border px-2.5 py-2.5 text-center flex flex-col items-center gap-1 ${TILE_TONES[tone]}`}>
            <p className="text-[10px] font-bold leading-tight text-slate-600 dark:text-slate-300">{caption}</p>
            <span className="rounded-full bg-white/80 dark:bg-slate-900/60 p-2.5 shadow-sm">
                <Icon className="w-6 h-6" strokeWidth={2} />
            </span>
            {children}
        </div>
    );
}

function Legend({ items }) {
    return (
        <ul className="space-y-1 text-xs min-w-0">
            {items.map((r) => (
                <li key={r.key} className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1 min-w-0">
                    <span className="flex items-center gap-2 min-w-0">
                        <span className="inline-block w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: r.color }} />
                        <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{r.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-800 dark:text-white">{fmtPct(r.pct)}</strong>
                        <span className="ml-2 hidden sm:inline">{money0(r.ttc)}</span>
                    </span>
                </li>
            ))}
        </ul>
    );
}

/** Tuile « article / fournisseur / client » le plus ou le moins actif. */
function ActivityTile({ icon, caption, tone, row, kind, empty }) {
    const text = {
        blue: 'text-blue-600 dark:text-blue-400',
        green: 'text-emerald-600 dark:text-emerald-400',
        orange: 'text-orange-600 dark:text-orange-400',
        red: 'text-red-600 dark:text-red-400',
        amber: 'text-amber-600 dark:text-amber-400',
    }[tone] || 'text-slate-600';
    return (
        <TopTile icon={icon} caption={caption} tone={tone}>
            {row ? (
                <>
                    <p className="text-xs font-extrabold text-slate-800 dark:text-white leading-tight line-clamp-2">{row.name}</p>
                    <p className={`text-[11px] font-bold ${text}`}>
                        {kind === 'article'
                            ? `${Number(row.qty).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${row.unit || 'u'}`
                            : `${row.commandes} Commande${row.commandes > 1 ? 's' : ''}`}
                    </p>
                    <p className="text-[11px] font-bold tabular-nums text-slate-700 dark:text-slate-200">{money0(row.montant)} DH</p>
                </>
            ) : <p className="text-[11px] text-slate-400">{empty}</p>}
        </TopTile>
    );
}

const emptyInteraction = {
    visits: 0,
    pageviews: 0,
    contact_clicks: 0,
    espace_pro_clicks: 0,
    prospects: 0,
    cumul_visits: 0,
};

export default function AnnualDashboard({ children }) {
    const { can } = useAuth();
    const canInteraction = can('nav.interaction.frequentation');
    const [filters, setFilters] = useState({ exercice: currentExercice(), mois: '' });
    const [data, setData] = useState(emptyData);
    const [meta, setMeta] = useState({});
    const [interaction, setInteraction] = useState(emptyInteraction);
    const [suppliers, setSuppliers] = useState([]);
    const [reliquatSupplierId, setReliquatSupplierId] = useState('');
    const [reliquatBySupplier, setReliquatBySupplier] = useState(null);
    const [reliquatLoading, setReliquatLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const requestRef = useRef(0);
    const reliquatReqRef = useRef(0);
    const months = useMemo(() => monthOptionsForExercice(filters.exercice), [filters.exercice]);

    useEffect(() => {
        api.get('/suppliers', { params: { all: 1 } })
            .then((r) => setSuppliers(r.data.data ?? []))
            .catch(() => setSuppliers([]));
    }, []);

    useEffect(() => {
        if (!reliquatSupplierId) {
            setReliquatBySupplier(null);
            setReliquatLoading(false);
            return undefined;
        }
        const token = ++reliquatReqRef.current;
        setReliquatLoading(true);
        const params = {
            exercice: filters.exercice,
            supplier_id: reliquatSupplierId,
            skip_alertes: 1,
        };
        if (filters.mois) params.mois = filters.mois;
        api.get('/supplier-analysis', { params })
            .then((r) => {
                if (token !== reliquatReqRef.current) return;
                const s = r.data.data?.surplus ?? {};
                const total = Number(s.total) || 0;
                const recu = Number(s.recu) || 0;
                setReliquatBySupplier({
                    total,
                    recu,
                    reste: Math.max(total - recu, 0),
                    credit: Number(s.credit) || 0,
                    attendu: Number(s.attendu) || 0,
                });
            })
            .catch(() => {
                if (token !== reliquatReqRef.current) return;
                setReliquatBySupplier({ total: 0, recu: 0, reste: 0, credit: 0, attendu: 0 });
            })
            .finally(() => {
                if (token === reliquatReqRef.current) setReliquatLoading(false);
            });
        return undefined;
    }, [reliquatSupplierId, filters.exercice, filters.mois]);

    const load = useCallback(() => {
        const token = ++requestRef.current;
        setLoading(true);
        setError('');
        const params = { exercice: filters.exercice };
        if (filters.mois) params.mois = filters.mois;
        const range = siteStatsRange(filters.exercice, filters.mois);
        const cumulRange = { from: '2024-01-01', to: range.to };
        const annualReq = api.get('/dashboard/annual', { params });
        const siteReq = canInteraction
            ? api.get('/site-stats', { params: range }).catch(() => null)
            : Promise.resolve(null);
        const siteCumulReq = canInteraction
            ? api.get('/site-stats', { params: cumulRange }).catch(() => null)
            : Promise.resolve(null);

        Promise.all([annualReq, siteReq, siteCumulReq])
            .then(([annualRes, siteRes, siteCumulRes]) => {
                if (token !== requestRef.current) return;
                setData({ ...emptyData, ...(annualRes.data.data ?? {}) });
                setMeta(annualRes.data.meta ?? {});
                const totals = siteRes?.data?.meta?.totals || {};
                const cumulVisits = Number(siteCumulRes?.data?.meta?.totals?.visits) || 0;
                setInteraction({
                    ...emptyInteraction,
                    ...totals,
                    cumul_visits: cumulVisits,
                });
            })
            .catch(() => {
                if (token !== requestRef.current) return;
                setData(emptyData);
                setInteraction(emptyInteraction);
                setError('Impossible de charger le tableau de bord.');
            })
            .finally(() => {
                if (token === requestRef.current) setLoading(false);
            });
    }, [filters, canInteraction]);

    useEffect(() => { load(); }, [load]);

    const periodLabel = filters.mois
        ? (months.find((m) => m.value === filters.mois)?.label || filters.mois)
        : `Exercice ${filters.exercice}`;
    const prevLabel = String(meta.exercice_precedent || Number(filters.exercice) - 1);

    const { cards, monthly, indicateurs: ind, resume, top } = data;
    const reliquat = reliquatBySupplier || data.reliquat || emptyData.reliquat;
    const bottom = data.bottom || {};
    const labels = monthly.map((m) => m.label);
    // Les mois sans aucun bon après le dernier mois renseigné ne sont pas tracés
    // (évite une courbe qui retombe à 0 pour les mois à venir).
    const lastMonth = monthly.reduce((last, m) => (m.achats || m.ventes ? m.month : last), 0);
    const hasMonthly = monthly.some((m) => m.achats || m.ventes || m.surplus);
    const hasStatuts = monthly.some((m) => ['paye', 'inst', 'report', 'imp', 'deva', 'surplus'].some((k) => m[k]));

    const repartition = (data.repartition || []).map((r) => ({
        ...r,
        label: REPARTITION_META[r.key]?.label || r.label,
        color: REPARTITION_META[r.key]?.color || '#94a3b8',
    }));

    const interactionItems = [
        { key: 'visits', label: 'Visites', value: interaction.visits, color: INTERACTION_COLORS.visits },
        { key: 'contact', label: 'Contactez-nous', value: interaction.contact_clicks, color: INTERACTION_COLORS.contact },
        { key: 'espace_pro', label: 'Espace pro', value: interaction.espace_pro_clicks, color: INTERACTION_COLORS.espace_pro },
        { key: 'prospects', label: 'Demandes', value: interaction.prospects, color: INTERACTION_COLORS.prospects },
    ];
    const interactionTotal = interactionItems.reduce((s, i) => s + (Number(i.value) || 0), 0);

    const solde = data.solde_fournisseurs || { labels: [], series: [] };

    const sumMsg = () => {
        if (resume.performant) {
            const growth = resume.croissance_ventes !== null && resume.croissance_ventes !== undefined
                ? `Progression des ventes de ${signedPct(resume.croissance_ventes)}, `
                : '';
            return `${growth}une marge brute de ${money0(resume.marge)} DH et un résultat net de ${money0(resume.resultat)} DH.`;
        }
        if ((resume.marge || 0) <= 0) {
            return `Les achats dépassent les ventes de ${money0(Math.abs(resume.marge))} DH sur la période (marge brute négative).`;
        }
        return `Les ventes reculent de ${signedPct(Math.abs(resume.croissance_ventes || 0)).replace('+', '-')} par rapport à ${prevLabel}.`;
    };

    return (
        <div className={`space-y-4 transition-opacity ${loading ? 'opacity-70' : ''}`}>
            {/* Bande « Analyse Annuelle » + cartes KPI verrouillées en haut (écrans larges, 4 cartes sur une ligne). */}
            <div className="space-y-3 xl:sticky xl:-top-4 xl:z-20 xl:-mx-6 xl:px-6 xl:-mt-4 xl:pt-4 xl:pb-2 xl:bg-slate-50 xl:dark:bg-slate-950 xl:shadow-[0_6px_8px_-6px_rgba(15,23,42,0.18)]">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-sm px-4 py-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-brand-navy dark:text-white">
                            <BarChart3 className="w-6 h-6 shrink-0" strokeWidth={2.4} />
                            <span className="min-w-0 sm:truncate">Analyse Annuelle – {periodLabel}</span>
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Vue globale de l&apos;activité commerciale, des règlements et des performances
                        </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-[auto_1fr_auto] gap-2 items-end min-w-0 lg:w-[34rem]">
                        <FilterField label="Exercice">
                            <ExercicePills
                                value={filters.exercice}
                                onChange={(exercice) => setFilters({ exercice, mois: '' })}
                                tone="dark"
                            />
                        </FilterField>
                        <FilterField label="Mois">
                            <select value={filters.mois} onChange={(e) => setFilters((f) => ({ ...f, mois: e.target.value }))} className={inputClass}>
                                {months.map((m) => <option key={m.value || 'all'} value={m.value}>{m.label}</option>)}
                            </select>
                        </FilterField>
                        <button type="button" onClick={load} disabled={loading} className="btn-secondary text-xs h-[34px] px-4 inline-flex items-center justify-center gap-1.5 col-span-2 sm:col-span-1">
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Actualiser
                        </button>
                    </div>
                </div>
            </div>

            {error ? <p className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-300">{error}</p> : null}

            <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 ${canInteraction ? 'xl:grid-cols-6' : 'xl:grid-cols-5'}`}>
                <BigCard
                    label="Achats TTC"
                    value={cards.achats.value}
                    deltaPct={cards.achats.delta_pct}
                    prevLabel={prevLabel}
                    tone="red"
                    icon={ShoppingCart}
                    cumul={cards.achats.cumul}
                />
                <BigCard
                    label="Ventes TTC"
                    value={cards.ventes.value}
                    deltaPct={cards.ventes.delta_pct}
                    prevLabel={prevLabel}
                    tone="green"
                    icon={TrendingUp}
                    cumul={cards.ventes.cumul}
                />
                <BigCard
                    label="Solde Frns"
                    sub="Reste à payer"
                    value={cards.solde_frns?.value ?? 0}
                    deltaPct={cards.solde_frns?.delta_pct}
                    prevLabel={prevLabel}
                    tone="yellow"
                    icon={Truck}
                    cumul={cards.solde_frns?.cumul}
                    help="Solde fournisseurs = achats TTC − règlements (hors Imp / Dévalidé / Report) sur la période."
                />
                <BigCard
                    label="Solde Clt"
                    sub="Reste à encaisser"
                    value={cards.solde_clt?.value ?? 0}
                    deltaPct={cards.solde_clt?.delta_pct}
                    prevLabel={prevLabel}
                    tone="violet"
                    icon={Users}
                    cumul={cards.solde_clt?.cumul}
                    help="Solde clients = ventes TTC − règlements clients sur la période."
                />
                <BigCard
                    label="Reliquat"
                    sub="Surplus payé"
                    value={cards.surplus.value}
                    deltaPct={cards.surplus.delta_pct}
                    prevLabel={prevLabel}
                    tone="blue"
                    icon={Coins}
                    goodWhenUp={false}
                    help="Reliquat = montant payé en trop à un fournisseur (règlements Payé / En instance moins les montants affectés aux bons)."
                />
                {canInteraction ? (
                    <BigCard
                        label="Interaction"
                        sub="Visites du site"
                        value={interaction.visits}
                        deltaPct={null}
                        prevLabel={prevLabel}
                        tone="orange"
                        icon={Activity}
                        unit=""
                        cumul={interaction.cumul_visits}
                        cumulUnit="visites"
                        showDelta
                        to="/interaction/frequentation"
                        help="Nombre de visites du site public sur la période. Les comptes ERP ne sont pas comptés."
                    />
                ) : null}
            </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Panel title="Achats / Ventes / Reliquat (surplus) par Mois (TTC)" icon={BarChart3}>
                    <BarsChart
                        labels={labels}
                        datasets={[
                            { label: 'Achats TTC', color: COLORS.achats, data: monthly.map((m) => m.achats) },
                            { label: 'Ventes TTC', color: COLORS.ventes, data: monthly.map((m) => m.ventes) },
                            { label: 'Reliquat (surplus) TTC', color: COLORS.surplus, data: monthly.map((m) => m.surplus) },
                        ]}
                        height={230}
                        empty={!hasMonthly && !loading}
                    />
                </Panel>
                <Panel title="Évolution des Achats et Ventes (TTC)" icon={TrendingUp}>
                    <BarsChart
                        labels={labels}
                        datasets={[
                            { type: 'line', label: 'Achats TTC', color: COLORS.achats, data: monthly.map((m) => (m.month <= lastMonth ? m.achats : null)) },
                            { type: 'line', label: 'Ventes TTC', color: COLORS.ventes, data: monthly.map((m) => (m.month <= lastMonth ? m.ventes : null)) },
                        ]}
                        height={230}
                        empty={!hasMonthly && !loading}
                    />
                </Panel>
            </div>

            <div
                className={`grid grid-cols-1 xl:grid-cols-2 gap-4 ${
                    canInteraction
                        ? '2xl:grid-cols-[minmax(0,0.65fr)_minmax(0,0.95fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]'
                        : '2xl:grid-cols-3'
                }`}
            >
                {canInteraction ? (
                    <Panel title="Interaction" icon={Activity}>
                        <div className="flex flex-col items-center gap-2">
                            <DonutChart
                                items={interactionItems.map((r) => ({ label: r.label, value: r.value, color: r.color }))}
                                centerTop="Visites"
                                centerBottom={money0(interaction.visits)}
                                height={130}
                            />
                            <CountLegend items={interactionItems} />
                        </div>
                        <p className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400 text-center">
                            Site · {periodLabel}
                            {interactionTotal === 0 && !loading ? ' — aucune donnée' : ''}
                        </p>
                    </Panel>
                ) : null}

                <Panel title="Répartition des Règlements (TTC)" icon={PieChart}>
                    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,170px)_1fr] gap-3 items-center">
                        <DonutChart
                            items={repartition.map((r) => ({ label: r.label, value: r.ttc, color: r.color }))}
                            centerBottom={`${money0(data.reglements_total)}`}
                            centerTop="DH TTC"
                            height={170}
                        />
                        <Legend items={repartition} />
                    </div>
                    <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">Règlements fournisseurs, ventilés par statut.</p>
                </Panel>

                <Panel title="Évolution du Solde (Reste à payer) par Fournisseur (TTC)" icon={TrendingUp}>
                    <BarsChart
                        labels={solde.labels}
                        datasets={solde.series.map((s, i) => ({
                            type: 'line',
                            label: s.name,
                            color: SUPPLIER_LINE_COLORS[i % SUPPLIER_LINE_COLORS.length],
                            data: s.data,
                        }))}
                        height={210}
                        empty={!solde.series.length && !loading}
                    />
                </Panel>

                <Panel title="Évolution des Statuts des Règlements" icon={BarChart3}>
                    <BarsChart
                        labels={labels}
                        stacked
                        datasets={['paye', 'inst', 'imp', 'report', 'deva', 'surplus'].map((k) => ({
                            label: REPARTITION_META[k].label,
                            color: REPARTITION_META[k].color,
                            data: monthly.map((m) => m[k]),
                        }))}
                        height={210}
                        empty={!hasStatuts && !loading}
                    />
                </Panel>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.5fr_0.85fr] gap-4">
                <Panel title="Top 3 des Activités" icon={Crown}>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <ActivityTile icon={Package} caption="Article le Plus Actif" tone="blue" kind="article" row={top.article} empty="Aucune vente" />
                        <ActivityTile icon={Truck} caption="Fournisseur le Plus Actif" tone="green" kind="partner" row={top.fournisseur} empty="Aucun achat" />
                        <ActivityTile icon={Users} caption="Client le Plus Actif" tone="orange" kind="partner" row={top.client} empty="Aucune vente" />
                        <ActivityTile icon={TrendingDown} caption="Article Moins Actif" tone="amber" kind="article" row={bottom.article} empty="Un seul article" />
                        <ActivityTile icon={TrendingDown} caption="Fournisseur Moins Actif" tone="amber" kind="partner" row={bottom.fournisseur} empty="Un seul fournisseur" />
                        <ActivityTile icon={TrendingDown} caption="Client Moins Actif" tone="amber" kind="partner" row={bottom.client} empty="Un seul client" />
                    </div>
                    <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                        Sur la période : article par quantité vendue, fournisseur et client par montant TTC. « Moins actif » = le plus faible parmi ceux qui ont eu de l&apos;activité.
                    </p>
                </Panel>

                <Panel title="Principaux Indicateurs de Performance (TTC)" icon={Gauge} className="flex flex-col" bodyClass="p-4 flex-1 flex flex-col">
                    <div className="grid flex-1 grid-cols-2 sm:grid-cols-5 auto-rows-fr gap-2.5">
                        <IndicatorTile label="Taux de Règlement" value={fmtPct(ind.taux_reglement)} tone="green" icon={CircleCheck} help="Règlements comptabilisés (Payé + En instance + reliquat) / achats TTC de la période." />
                        <IndicatorTile label="Taux des Chèques" value={fmtPct(ind.taux_cheque)} tone="blue" icon={Landmark} help="Part des règlements fournisseurs payés par chèque." />
                        <IndicatorTile label="Taux d'Espèces" value={fmtPct(ind.taux_especes)} tone="green" icon={Banknote} help="Part des règlements fournisseurs payés en espèces." />
                        <IndicatorTile label="Taux des Effets" value={fmtPct(ind.taux_effet)} tone="violet" icon={Receipt} help="Part des règlements fournisseurs payés par effet." />
                        <IndicatorTile label="Taux des Virements" value={fmtPct(ind.taux_virement)} tone="slate" icon={ArrowRightLeft} help="Part des règlements fournisseurs payés par virement." />
                        <IndicatorTile label="Taux Soldés" value={fmtPct(ind.taux_solde)} tone="green" icon={BadgeCheck} help="Part des règlements au statut Payé (soldés)." />
                        <IndicatorTile label="Taux d'Impayés" value={fmtPct(ind.taux_impaye)} tone="red" icon={TriangleAlert} help="Part des règlements au statut Impayé." />
                        <IndicatorTile label="Taux Dévalidés" value={fmtPct(ind.taux_deva)} tone="amber" icon={CircleX} help="Part des règlements au statut Dévalidé." />
                        <IndicatorTile label="Taux de Marge" value={fmtPct(ind.taux_marge)} tone={ind.taux_marge < 0 ? 'red' : 'green'} icon={TrendingUp} help="Marge brute / ventes TTC de la période." />
                        <IndicatorTile label="Taux de Reliquat" value={fmtPct(ind.taux_reliquat)} tone="orange" icon={Gauge} help="Part du total des règlements payée en trop (reliquat)." />
                    </div>
                    <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                        Taux de règlement : règlements comptabilisés rapportés aux achats. Modes de paiement, soldés, impayés, dévalidés et reliquat : part du total des règlements fournisseurs.
                        Marge : part des ventes. Survole une tuile pour sa définition.
                    </p>
                </Panel>

                <Panel
                    title="Analyse du Reliquat (surplus) TTC"
                    icon={PiggyBank}
                    right={(
                        <select
                            value={reliquatSupplierId}
                            onChange={(e) => setReliquatSupplierId(e.target.value)}
                            className="max-w-[11rem] sm:max-w-[14rem] rounded-lg border border-white/25 bg-white/15 text-white text-[11px] font-semibold px-2 py-1 outline-none focus:ring-2 focus:ring-white/30"
                            title="Filtrer par fournisseur"
                        >
                            <option value="" className="text-slate-900">Tous les fournisseurs</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id} className="text-slate-900">{s.name}</option>
                            ))}
                        </select>
                    )}
                >
                    <div className={`space-y-2 transition-opacity ${reliquatLoading ? 'opacity-60' : ''}`}>
                        <div className="rounded-xl border border-violet-200 bg-gradient-to-br from-violet-100 via-violet-50 to-white dark:from-violet-900/50 dark:via-violet-950/50 dark:to-slate-900 dark:border-violet-800/60 px-3 py-2 shadow-sm">
                            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5"><Coins className="w-3.5 h-3.5 text-violet-600" />Total Reliquat (surplus)</p>
                            <p className="text-lg font-extrabold tabular-nums text-violet-700 dark:text-violet-300">{money0(reliquat.total)} DH</p>
                        </div>
                        <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white dark:from-emerald-900/50 dark:via-emerald-950/50 dark:to-slate-900 dark:border-emerald-800/60 px-3 py-2 shadow-sm">
                            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5"><CircleCheck className="w-3.5 h-3.5 text-emerald-600" />Reliquat Récupéré</p>
                            <p className="text-lg font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">{money0(reliquat.recu)} DH</p>
                        </div>
                        <div className="rounded-xl border border-orange-200 bg-gradient-to-br from-orange-100 via-orange-50 to-white dark:from-orange-900/50 dark:via-orange-950/50 dark:to-slate-900 dark:border-orange-800/60 px-3 py-2 shadow-sm">
                            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5 text-orange-600" />Reste à Récupérer</p>
                            <p className="text-lg font-extrabold tabular-nums text-orange-700 dark:text-orange-300">{money0(reliquat.reste)} DH</p>
                            {reliquat.reste > 0.009 ? (
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    dont crédit {money0(reliquat.credit)} · attendu {money0(reliquat.attendu)}
                                </p>
                            ) : null}
                        </div>
                        {can('nav.fournisseurs.analyse-financiere') ? (
                            <Link
                                to={reliquatSupplierId
                                    ? `/fournisseurs/analyse-financiere?supplier_id=${reliquatSupplierId}`
                                    : '/fournisseurs/analyse-financiere'}
                                className="block text-center text-[11px] font-bold text-brand-navy dark:text-blue-300 hover:underline pt-0.5"
                            >
                                Suivi des remboursements →
                            </Link>
                        ) : null}
                    </div>
                </Panel>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-4">
                <div className="min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-sm px-4 py-3">
                    <h3 className="text-sm font-extrabold text-brand-navy dark:text-white">Résumé – {periodLabel}</h3>
                    <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        <strong>Ventes TTC :</strong> {money0(resume.ventes)} DH &nbsp;|&nbsp; <strong>Achats TTC :</strong> {money0(resume.achats)} DH &nbsp;|&nbsp;
                        <strong> Marge brute TTC :</strong> {money0(resume.marge)} DH &nbsp;|&nbsp; <strong>Charges :</strong> {money0(resume.charges)} DH &nbsp;|&nbsp;
                        <strong> Résultat net :</strong> {money0(resume.resultat)} DH
                    </p>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        <strong>Reliquat (surplus) TTC :</strong> {money0(resume.surplus)} DH (Récupéré : {money0(resume.recu)}, Reste à récupérer : {money0(resume.reste_a_recuperer)}) &nbsp;|&nbsp;
                        <strong> Reste à payer fournisseurs :</strong> {money0(resume.reste_a_payer)} DH
                    </p>
                </div>
                <div className={`min-w-0 rounded-2xl border px-4 py-3 shadow-sm flex items-center gap-3 ${
                    resume.performant
                        ? 'bg-gradient-to-br from-emerald-100 via-emerald-50 to-white border-emerald-200 dark:from-emerald-900/50 dark:via-emerald-950/50 dark:to-slate-900 dark:border-emerald-800/60'
                        : 'bg-gradient-to-br from-amber-100 via-amber-50 to-white border-amber-200 dark:from-amber-900/50 dark:via-amber-950/50 dark:to-slate-900 dark:border-amber-800/60'
                }`}
                >
                    <span className={`shrink-0 rounded-full bg-gradient-to-br p-2 text-white shadow-md ${resume.performant ? 'from-emerald-400 to-emerald-700' : 'from-amber-400 to-amber-600'}`}>
                        {resume.performant ? <CircleCheck className="w-6 h-6" /> : <TriangleAlert className="w-6 h-6" />}
                    </span>
                    <div className="min-w-0">
                        <p className={`text-sm font-extrabold ${resume.performant ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
                            {resume.performant ? `${filters.mois ? 'Période' : 'Exercice'} performant !` : `${filters.mois ? 'Période' : 'Exercice'} à surveiller`}
                        </p>
                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-snug">{sumMsg()}</p>
                    </div>
                </div>
            </div>

            {/* Tableaux du dashboard : dans le même conteneur pour que la bande verrouillée reste visible jusqu'en bas. */}
            {children}
        </div>
    );
}
