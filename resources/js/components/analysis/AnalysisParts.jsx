import { useMemo } from 'react';
import { Chart } from 'react-chartjs-2';
import {
    Chart as ChartJS, ArcElement, DoughnutController, BarController, BarElement, LineController,
    LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend,
} from 'chart.js';
import { useTheme } from '../../contexts/ThemeContext';

ChartJS.register(
    ArcElement, DoughnutController, BarController, BarElement, LineController,
    LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend,
);

export const STATUS_COLORS = {
    paye: '#16a34a',
    inst: '#f59e0b',
    report: '#3b82f6',
    imp: '#ef4444',
    deva: '#64748b',
    surplus: '#8b5cf6',
    credit: '#16a34a',
    attendu: '#f97316',
    recu: '#3b82f6',
};

export function fmt(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtCompact(value) {
    const n = Number(value) || 0;
    const abs = Math.abs(n);
    if (abs >= 1_000_000) return `${(n / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} M`;
    if (abs >= 1_000) return `${(n / 1_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} k`;
    return n.toLocaleString('fr-FR', { maximumFractionDigits: 0 });
}

export function fmtPct(value) {
    if (value === null || value === undefined) return '—';
    return `${(Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

export function Panel({ title, icon: Icon, right, children, className = '', bodyClass = 'p-4' }) {
    return (
        <section className={`min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-sm overflow-hidden ${className}`}>
            <header className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                <h3 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 min-w-0">
                    {Icon && <Icon className="w-4 h-4 text-brand-navy dark:text-blue-300 shrink-0" strokeWidth={2.2} />}
                    <span className="truncate">{title}</span>
                </h3>
                {right}
            </header>
            <div className={bodyClass}>{children}</div>
        </section>
    );
}

const TONES = {
    navy: 'border-l-brand-navy text-brand-navy dark:text-blue-300',
    green: 'border-l-emerald-500 text-emerald-600 dark:text-emerald-400',
    amber: 'border-l-amber-500 text-amber-600 dark:text-amber-400',
    blue: 'border-l-blue-500 text-blue-600 dark:text-blue-400',
    red: 'border-l-red-500 text-red-600 dark:text-red-400',
    slate: 'border-l-slate-500 text-slate-600 dark:text-slate-300',
    violet: 'border-l-violet-500 text-violet-600 dark:text-violet-400',
    orange: 'border-l-orange-500 text-orange-600 dark:text-orange-400',
};

export function KpiTile({ label, value, sub, sub2, tone = 'navy', icon: Icon, suffix }) {
    return (
        <div className={`min-w-0 rounded-xl border border-slate-200/80 dark:border-slate-700/80 border-l-4 bg-white dark:bg-slate-900 px-3 py-2.5 shadow-sm ${TONES[tone] || TONES.navy}`}>
            <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">{label}</p>
                {Icon && <Icon className="w-4 h-4 shrink-0 opacity-80" strokeWidth={2} />}
            </div>
            <p className="mt-1 text-base sm:text-lg font-bold tabular-nums leading-tight truncate">
                {fmt(value)}{suffix ? <span className="ml-1 text-[11px] font-semibold opacity-70">{suffix}</span> : null}
            </p>
            {sub ? <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums truncate">{sub}</p> : null}
            {sub2 ? <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums truncate">{sub2}</p> : null}
        </div>
    );
}

export function EmptyHint({ children = 'Aucune donnée sur cette période' }) {
    return (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400 pointer-events-none">{children}</p>
    );
}

export function DonutChart({ items, centerTop, centerBottom, height = 210 }) {
    const { dark } = useTheme();
    const values = items.map((i) => Math.max(Number(i.value) || 0, 0));
    const total = values.reduce((s, v) => s + v, 0);

    const data = useMemo(() => ({
        labels: items.map((i) => i.label),
        datasets: [{
            data: total > 0 ? values : [1],
            backgroundColor: total > 0 ? items.map((i) => i.color) : [dark ? '#334155' : '#e2e8f0'],
            borderWidth: 2,
            borderColor: dark ? '#0f172a' : '#ffffff',
            hoverOffset: 4,
        }],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [JSON.stringify(items), dark, total]);

    const options = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        animation: { duration: 500 },
        plugins: {
            legend: { display: false },
            tooltip: {
                enabled: total > 0,
                callbacks: {
                    label: (ctx) => ` ${ctx.label} : ${fmt(ctx.parsed)} (${total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0} %)`,
                },
            },
        },
    }), [total]);

    return (
        <div className="relative mx-auto w-full max-w-[240px]" style={{ height }}>
            <Chart type="doughnut" data={data} options={options} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                {centerTop ? <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{centerTop}</span> : null}
                {centerBottom ? <span className="text-sm font-bold tabular-nums text-slate-800 dark:text-white">{centerBottom}</span> : null}
            </div>
        </div>
    );
}

/**
 * Barres (empilées ou groupées) + courbe optionnelle.
 * datasets: [{ label, data, color, type?: 'line' }]
 */
export function BarsChart({ labels, datasets, stacked = false, height = 260, showLegend = true, empty = false }) {
    const { dark } = useTheme();
    const textColor = dark ? '#cbd5e1' : '#475569';
    const gridColor = dark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.07)';

    const data = useMemo(() => ({
        labels,
        datasets: datasets.map((d) => (d.type === 'line'
            ? {
                type: 'line',
                label: d.label,
                data: d.data,
                borderColor: d.color,
                backgroundColor: d.color,
                borderWidth: 2.5,
                pointRadius: 3,
                tension: 0.3,
                order: 0,
            }
            : {
                type: 'bar',
                label: d.label,
                data: d.data,
                backgroundColor: d.color,
                borderRadius: 4,
                borderSkipped: false,
                maxBarThickness: 34,
                order: 1,
            })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [JSON.stringify(labels), JSON.stringify(datasets)]);

    const options = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 500 },
        plugins: {
            legend: showLegend
                ? { position: 'bottom', labels: { color: textColor, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 8, font: { size: 11, weight: '600' } } }
                : { display: false },
            tooltip: {
                callbacks: { label: (ctx) => ` ${ctx.dataset.label} : ${fmt(ctx.parsed.y)}` },
            },
        },
        scales: {
            x: { stacked, grid: { display: false }, border: { display: false }, ticks: { color: textColor, font: { size: 11, weight: '600' } } },
            y: {
                stacked,
                grid: { color: gridColor },
                border: { display: false },
                ticks: { color: textColor, font: { size: 11 }, callback: (v) => fmtCompact(v) },
            },
        },
    }), [stacked, showLegend, textColor, gridColor]);

    return (
        <div className="relative" style={{ height }}>
            <Chart type="bar" data={data} options={options} />
            {empty ? <EmptyHint /> : null}
        </div>
    );
}

export const inputClass =
    'w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-2.5 py-2 text-xs outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy';

export function FilterField({ label, children }) {
    return (
        <div className="min-w-0">
            <label className="field-label field-label-compact">{label}</label>
            {children}
        </div>
    );
}
