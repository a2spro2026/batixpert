import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    AlignLeft, Banknote, ChevronLeft, ChevronRight, Wallet, Download, ExternalLink, Eye, FileText, Image as ImageIcon,
    Bell, LogOut, Minus, Moon, Paperclip, Pencil, Plus, RefreshCw, Sun, Trash2, Upload, X,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { openPrintPreview } from '../lib/printDocument';
import { exitAppCompletely } from '../lib/appGate';

// Couleur de statut : `tone` = pastille, `card` = carte mobile entière, `tr` = ligne entière du tableau.
// Validé = vert · Payé = orange · Annulé = violet · Reporté = jaune · Refusé = rouge.
const STATUTS = [
    {
        value: 'valide', label: 'Validé',
        tone: 'bg-emerald-600 text-white border-emerald-700 dark:bg-emerald-500 dark:border-emerald-300',
        card: 'bg-emerald-100 border-emerald-400 dark:bg-emerald-500/25 dark:border-emerald-400/60',
        tr: 'bg-emerald-100 hover:brightness-95 dark:bg-emerald-500/25',
    },
    {
        value: 'paye', label: 'Payé',
        tone: 'bg-orange-500 text-white border-orange-600 dark:bg-orange-500 dark:border-orange-300',
        card: 'bg-orange-100 border-orange-400 dark:bg-orange-500/25 dark:border-orange-400/60',
        tr: 'bg-orange-100 hover:brightness-95 dark:bg-orange-500/25',
    },
    {
        value: 'annule', label: 'Annulé',
        tone: 'bg-violet-600 text-white border-violet-700 dark:bg-violet-500 dark:border-violet-300',
        card: 'bg-violet-100 border-violet-400 dark:bg-violet-500/25 dark:border-violet-400/60',
        tr: 'bg-violet-100 hover:brightness-95 dark:bg-violet-500/25',
    },
    {
        value: 'reporte', label: 'Reporté',
        tone: 'bg-yellow-400 text-yellow-950 border-yellow-500 dark:bg-yellow-400 dark:border-yellow-200',
        card: 'bg-yellow-100 border-yellow-400 dark:bg-yellow-400/20 dark:border-yellow-300/60',
        tr: 'bg-yellow-100 hover:brightness-95 dark:bg-yellow-400/20',
    },
    {
        value: 'refuse', label: 'Refusé',
        tone: 'bg-red-600 text-white border-red-700 dark:bg-red-500 dark:border-red-300',
        card: 'bg-red-100 border-red-400 dark:bg-red-500/25 dark:border-red-400/60',
        tr: 'bg-red-100 hover:brightness-95 dark:bg-red-500/25',
    },
];

const PERIODS = [
    { value: 'jour', label: 'Jour' },
    { value: 'semaine', label: 'Semaine' },
    { value: 'mois', label: 'Mois' },
];

const FILE_ACCEPT = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt';

const MODES_REGLEMENT = [
    { value: 'especes', label: 'Espèces' },
    { value: 'cheque', label: 'Chèque' },
    { value: 'virement', label: 'Virement' },
    { value: 'effet', label: 'Effet' },
    { value: 'carte', label: 'Carte' },
    { value: 'autre', label: 'Autre' },
];

const MODE_TONES = {
    especes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    cheque: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
    virement: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
    effet: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    carte: 'bg-pink-100 text-pink-800 dark:bg-pink-500/20 dark:text-pink-300',
    autre: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
};

function modeLabel(value) {
    return MODES_REGLEMENT.find((m) => m.value === value)?.label || '';
}

function uid() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sumReglements(list) {
    return list.reduce((total, r) => total + parseAmount(r.montant), 0);
}

const emptyForm = {
    tache_date: '',
    titre: '',
    description: '',
    concerne: '',
    montant: '0.00',
    montant_paye: '0.00',
    reglements: [],
    solde: '0.00',
    type: '',
    remarque: '',
    date_execution: '',
    date_encaissement: '',
};

// 16 px minimum sur mobile : en dessous, iOS zoome la page au focus d'un champ.
const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base text-slate-900 outline-none transition focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/25 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-400/25 dark:[color-scheme:dark] sm:text-sm';
const amountInputClass = `${inputClass} font-semibold tabular-nums text-right`;
const readOnlyClass =
    'w-full rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 text-base font-semibold text-slate-600 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 sm:text-sm';

function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shiftDate(iso, period, step) {
    const d = new Date(`${iso}T12:00:00`);
    if (period === 'jour') d.setDate(d.getDate() + step);
    else if (period === 'semaine') d.setDate(d.getDate() + 7 * step);
    else d.setMonth(d.getMonth() + step, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function frDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
}

function parseAmount(value) {
    if (value === '' || value === null || value === undefined) return 0;
    const normalized = String(value).replace(/\s/g, '').replace(',', '.');
    const n = parseFloat(normalized);
    return Number.isFinite(n) ? n : 0;
}

function toFixedAmount(value) {
    return parseAmount(value).toFixed(2);
}

function formatMontant(value) {
    return (Number(value) || 0)
        .toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .replace(',', '.');
}

function formatSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} o`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} Ko`;
    return `${(b / (1024 * 1024)).toFixed(1)} Mo`;
}

function statutInfo(value) {
    return STATUTS.find((s) => s.value === value) || null;
}

function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function buildPrintHtml(row) {
    const cell = (v) => esc(v) || '—';
    const attachments = row.attachments || [];
    const attachmentsRow = attachments.length
        ? `<tr><th>Pièces importées</th><td colspan="3">${attachments.map((a) => esc(a.name)).join(' • ')}</td></tr>`
        : '';
    const reglements = row.reglements || [];
    const reglementsRow = reglements.length
        ? `<tr><th>Règlements (${reglements.length})</th><td colspan="3">${reglements
            .map((r, i) => `N°${i + 1} — ${esc(r.date_fr || '—')} — <strong>${formatMontant(r.montant)}</strong>${r.mode ? ` (${esc(modeLabel(r.mode))})` : ''}`)
            .join('<br>')}</td></tr>`
        : '';
    const imageAttachments = attachments.filter((a) => a.is_image && a.url);
    const imagesBlock = imageAttachments.length
        ? `<div style="margin-top:18px;page-break-inside:avoid"><h2 style="font-size:14px;color:#1e3a5f;margin:0 0 8px">Pièces jointes (aperçu)</h2>${imageAttachments
            .map((a) => `<div style="margin-bottom:12px"><div style="font-size:11px;color:#475569;margin-bottom:4px">${esc(a.name)}</div><img src="${esc(a.url)}" alt="${esc(a.name)}" style="max-width:100%;max-height:420px;border:1px solid #cbd5e1;border-radius:6px" /></div>`)
            .join('')}</div>`
        : '';

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Tâche ${esc(row.reference)}</title>
<style>body{font-family:Arial,sans-serif;padding:32px;color:#1e293b}h1{color:#1e3a5f;font-size:22px;border-bottom:3px solid #f97316;padding-bottom:8px}
table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #cbd5e1;padding:8px;font-size:12px;text-align:left;vertical-align:top}
th{background:#1e3a5f;color:#fff;width:22%;font-weight:700}.badge{background:#ffedd5;color:#c2410c;padding:4px 10px;border-radius:999px;font-weight:700;font-size:14px}
</style></head><body>
<h1>BATIXPERT — Tâche <span class="badge">${esc(row.reference)}</span></h1>
<table>
<tr><th>Date</th><td>${cell(row.tache_date)}</td><th>Réf</th><td>${cell(row.reference)}</td></tr>
<tr><th>Titre</th><td colspan="3">${cell(row.titre)}</td></tr>
<tr><th>Description</th><td colspan="3">${cell(row.description)}</td></tr>
<tr><th>Concerné(e)</th><td>${cell(row.concerne)}</td><th>Statut</th><td>${cell(statutInfo(row.statut)?.label)}</td></tr>
<tr><th>Mnt</th><td>${formatMontant(row.montant)}</td><th>Mnt payé</th><td>${formatMontant(row.montant_paye)}</td></tr>
${reglementsRow}
<tr><th>Solde</th><td><strong>${formatMontant(row.solde)}</strong></td><th>Type</th><td>${cell(row.type)}</td></tr>
<tr><th>Date exécution</th><td>${cell(row.date_execution)}</td><th>Date encaiss</th><td>${cell(row.date_encaissement)}</td></tr>
<tr><th>Remarque</th><td colspan="3">${cell(row.remarque)}</td></tr>
${attachmentsRow}
</table>
${imagesBlock}
</body></html>`;
}

function openPdf(row) {
    openPrintPreview(buildPrintHtml(row), {
        title: `Tâche ${row.reference || ''}`,
        filename: `tache-${row.reference || row.id}`,
    });
}

function Field({ label, children }) {
    return (
        <div className="min-w-0">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">{label}</label>
            {children}
        </div>
    );
}

function FormPanel({
    form,
    nextRef,
    editingRef,
    existingFiles,
    newFiles,
    fileInputRef,
    saving,
    error,
    onChange,
    onAmountBlur,
    onChangePaye,
    onAddReglement,
    onRemoveReglement,
    onChangeReglement,
    onAddFiles,
    onRemoveExistingFile,
    onRemoveNewFile,
    onClose,
    onSubmit,
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
            <div
                className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl dark:border dark:border-slate-700 dark:bg-slate-900 sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b-2 border-orange-500 bg-[#1e3a5f] px-5 py-3.5">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-white">
                        {editingRef ? `Modifier tâche ${editingRef}` : 'Nouvelle tâche'}
                    </h3>
                    <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Fermer">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
                    <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3">
                        {error ? (
                            <div className="col-span-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300 sm:col-span-3">{error}</div>
                        ) : null}
                        <Field label="Date">
                            <input type="date" required value={form.tache_date} onChange={(e) => onChange('tache_date', e.target.value)} className={inputClass} />
                        </Field>
                        <Field label="Réf">
                            <input type="text" readOnly value={editingRef || nextRef} className={readOnlyClass} />
                        </Field>
                        <div className="col-span-2 sm:col-span-1">
                            <Field label="Titre">
                                <input type="text" required value={form.titre} onChange={(e) => onChange('titre', e.target.value)} className={inputClass} />
                            </Field>
                        </div>
                        <div className="col-span-2 sm:col-span-3">
                            <Field label="Description">
                                <textarea rows={2} value={form.description} onChange={(e) => onChange('description', e.target.value)} className={inputClass} />
                            </Field>
                        </div>
                        <Field label="Concerné(e)">
                            <input type="text" value={form.concerne} onChange={(e) => onChange('concerne', e.target.value)} className={inputClass} />
                        </Field>
                        <Field label="Mnt">
                            <input
                                type="text"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={form.montant}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) => onChange('montant', e.target.value)}
                                onBlur={() => onAmountBlur('montant')}
                                className={amountInputClass}
                            />
                        </Field>
                        {form.reglements.length > 1 ? (
                            <Field label={`Mnt payé (${form.reglements.length} règl.)`}>
                                <input type="text" readOnly value={form.montant_paye} className={`${readOnlyClass} text-right tabular-nums`} title="Total des règlements : modifiez les lignes ci-dessous" />
                            </Field>
                        ) : (
                            <Field label="Mnt payé">
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    aria-label="Mnt payé"
                                    value={form.montant_paye}
                                    onFocus={(e) => e.target.select()}
                                    onChange={(e) => onChangePaye(e.target.value)}
                                    onBlur={(e) => onChangePaye(e.target.value, true)}
                                    className={amountInputClass}
                                />
                            </Field>
                        )}
                        <Field label="Solde">
                            <input
                                type="text"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={form.solde}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) => onChange('solde', e.target.value)}
                                onBlur={() => onAmountBlur('solde')}
                                className={amountInputClass}
                            />
                        </Field>
                        <div className="col-span-2 sm:col-span-3">
                            <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3 dark:border-emerald-400/40 dark:bg-emerald-500/10">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                            Règlements ({form.reglements.length})
                                        </p>
                                        <p className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                                            Total payé {formatMontant(form.montant_paye)} · Reste {formatMontant(form.solde)}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onAddReglement}
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow hover:bg-emerald-500"
                                        title="Ajouter un règlement"
                                        aria-label="Ajouter un règlement"
                                    >
                                        <Plus className="h-5 w-5" />
                                    </button>
                                </div>

                                {form.reglements.length ? (
                                    <ul className="mt-2.5 space-y-2">
                                        {form.reglements.map((r, index) => (
                                            <li
                                                key={r.key}
                                                className="grid grid-cols-2 items-end gap-2 rounded-lg border border-emerald-200 bg-white p-2 dark:border-emerald-400/25 dark:bg-slate-900/70 sm:grid-cols-[1fr_1fr_1fr_auto]"
                                            >
                                                <label className="min-w-0">
                                                    <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">N°{index + 1} · Date</span>
                                                    <input type="date" value={r.date} onChange={(e) => onChangeReglement(r.key, 'date', e.target.value)} className={inputClass} />
                                                </label>
                                                <label className="min-w-0">
                                                    <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Montant</span>
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        placeholder="0.00"
                                                        value={r.montant}
                                                        onFocus={(e) => e.target.select()}
                                                        onChange={(e) => onChangeReglement(r.key, 'montant', e.target.value)}
                                                        onBlur={(e) => onChangeReglement(r.key, 'montant', e.target.value, true)}
                                                        className={amountInputClass}
                                                    />
                                                </label>
                                                <label className="min-w-0">
                                                    <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Mode</span>
                                                    <select value={r.mode} onChange={(e) => onChangeReglement(r.key, 'mode', e.target.value)} className={inputClass}>
                                                        <option value="">—</option>
                                                        {MODES_REGLEMENT.map((m) => (
                                                            <option key={m.value} value={m.value}>{m.label}</option>
                                                        ))}
                                                    </select>
                                                </label>
                                                <div className="flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveReglement(r.key)}
                                                        className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-500"
                                                        title="Retirer (annuler) ce règlement"
                                                        aria-label="Retirer ce règlement"
                                                    >
                                                        <Minus className="h-5 w-5" />
                                                    </button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Aucun règlement. Touchez + pour en ajouter un.</p>
                                )}
                            </div>
                        </div>
                        <Field label="Type">
                            <input type="text" value={form.type} onChange={(e) => onChange('type', e.target.value)} className={inputClass} />
                        </Field>
                        <Field label="Date exé">
                            <input type="date" value={form.date_execution} onChange={(e) => onChange('date_execution', e.target.value)} className={inputClass} />
                        </Field>
                        <Field label="Date encaiss">
                            <input type="date" value={form.date_encaissement} onChange={(e) => onChange('date_encaissement', e.target.value)} className={inputClass} />
                        </Field>
                        <div className="col-span-2 sm:col-span-2">
                            <Field label="Remarque">
                                <input type="text" value={form.remarque} onChange={(e) => onChange('remarque', e.target.value)} className={inputClass} />
                            </Field>
                        </div>

                        <div className="col-span-2 sm:col-span-3">
                            <Field label="Importer (reçu, chèque, relevé, fiche…)">
                                <div className="rounded-xl border border-dashed border-[#1e3a5f]/40 bg-slate-50/80 p-3 dark:border-sky-400/40 dark:bg-slate-800/60">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1e3a5f] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#25497a] dark:bg-sky-600 dark:hover:bg-sky-500">
                                            <Upload className="h-4 w-4 text-white" />
                                            Importer
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                multiple
                                                accept={FILE_ACCEPT}
                                                className="hidden"
                                                onChange={(e) => {
                                                    if (e.target.files?.length) onAddFiles(Array.from(e.target.files));
                                                    e.target.value = '';
                                                }}
                                            />
                                        </label>
                                        <span className="text-xs text-slate-600 dark:text-slate-300">
                                            Reçu, chèque, relevé, fiche (photo, PDF, Excel, Word…)
                                        </span>
                                    </div>

                                    {existingFiles.length > 0 || newFiles.length > 0 ? (
                                        <ul className="mt-2.5 space-y-1.5">
                                            {existingFiles.map((item) => (
                                                <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                                                    <a
                                                        href={item.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="flex min-w-0 items-center gap-2 font-medium text-[#1e3a5f] hover:underline dark:text-sky-300"
                                                    >
                                                        {item.is_image ? <ImageIcon className="h-4 w-4 shrink-0 text-orange-500 dark:text-orange-400" /> : <FileText className="h-4 w-4 shrink-0 text-[#1e3a5f] dark:text-sky-300" />}
                                                        <span className="truncate">{item.name}</span>
                                                        <span className="shrink-0 text-[11px] text-slate-400">({formatSize(item.size)})</span>
                                                    </a>
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveExistingFile(item.id)}
                                                        className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                                        title="Retirer cette pièce"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                </li>
                                            ))}
                                            {newFiles.map((entry) => (
                                                <li key={entry.key} className="flex items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50/50 px-2.5 py-1.5 text-xs dark:border-orange-500/40 dark:bg-orange-500/10">
                                                    <div className="flex min-w-0 items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
                                                        <Paperclip className="h-4 w-4 shrink-0 text-orange-500 dark:text-orange-400" />
                                                        <span className="truncate">{entry.file.name}</span>
                                                        <span className="shrink-0 text-[11px] text-slate-400">({formatSize(entry.file.size)})</span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveNewFile(entry.key)}
                                                        className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                                        title="Retirer"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : null}
                                </div>
                            </Field>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
                        <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                            Fermer
                        </button>
                        <button type="submit" disabled={saving} className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-60">
                            {saving ? '…' : 'Valider'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function AttachmentsModal({ row, uploading, error, onUpload, onDeleteAttachment, onClose }) {
    if (!row) return null;
    const attachments = row.attachments || [];
    const reglements = row.reglements || [];
    const info = statutInfo(row.statut);
    const montant = Number(row.montant) || 0;
    const solde = Number(row.solde) || 0;
    const paidPct = montant > 0 ? Math.min(100, Math.round(((Number(row.montant_paye) || 0) / montant) * 100)) : 0;
    const details = [
        ['Concerné(e)', row.concerne],
        ['Type', row.type],
        ['Date exé', row.date_execution],
        ['Date encaiss', row.date_encaissement],
    ].filter(([, value]) => value);

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
            <div
                className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl dark:border dark:border-slate-700 dark:bg-slate-900 sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-2 border-b-2 border-orange-500 bg-[#1e3a5f] px-4 py-3">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-orange-500 px-2 py-0.5 text-xs font-bold tracking-wide text-white">{row.reference}</span>
                            {info ? (
                                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${info.tone}`}>{info.label}</span>
                            ) : null}
                            {row.tache_date ? <span className="text-[11px] font-medium text-slate-300">{row.tache_date}</span> : null}
                        </div>
                        <h3 className="mt-1 text-base font-bold leading-snug text-white">{row.titre || '—'}</h3>
                    </div>
                    <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Fermer">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3 dark:bg-slate-950/40 sm:p-4">
                    {error ? (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">{error}</div>
                    ) : null}

                    <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                        <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-xl bg-slate-100 px-2 py-2 dark:bg-slate-800">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Montant</p>
                                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatMontant(row.montant)}</p>
                            </div>
                            <div className="rounded-xl bg-emerald-50 px-2 py-2 dark:bg-emerald-500/15">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Payé</p>
                                <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{formatMontant(row.montant_paye)}</p>
                            </div>
                            <div className={`rounded-xl px-2 py-2 ${solde > 0 ? 'bg-orange-50 dark:bg-orange-500/15' : 'bg-slate-100 dark:bg-slate-800'}`}>
                                <p className={`text-[10px] font-bold uppercase tracking-wider ${solde > 0 ? 'text-orange-700 dark:text-orange-300' : 'text-slate-500 dark:text-slate-400'}`}>Reste</p>
                                <p className={`mt-0.5 text-sm font-bold tabular-nums ${solde > 0 ? 'text-orange-700 dark:text-orange-300' : 'text-slate-900 dark:text-white'}`}>{formatMontant(solde)}</p>
                            </div>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all" style={{ width: `${paidPct}%` }} />
                        </div>
                        <p className="mt-1 text-right text-[11px] font-semibold text-slate-500 dark:text-slate-400">{paidPct}% réglé</p>
                    </section>

                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                        <div className="flex items-center gap-2 border-l-4 border-[#1e3a5f] bg-slate-50 px-3.5 py-2.5 dark:border-sky-400 dark:bg-slate-800/70">
                            <AlignLeft className="h-4 w-4 text-[#1e3a5f] dark:text-sky-300" />
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Description</h4>
                        </div>
                        <div className="p-3.5">
                            {row.description ? (
                                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-100">{row.description}</p>
                            ) : (
                                <p className="text-sm italic text-slate-400 dark:text-slate-500">Aucune description.</p>
                            )}
                            {details.length ? (
                                <dl className="mt-3 grid grid-cols-2 gap-2">
                                    {details.map(([label, value]) => (
                                        <div key={label} className="min-w-0 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/70">
                                            <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</dt>
                                            <dd className="truncate text-sm font-medium text-slate-800 dark:text-slate-100" title={value}>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            ) : null}
                            {row.remarque ? (
                                <p className="mt-2 rounded-lg border-l-4 border-orange-400 bg-orange-50 px-2.5 py-1.5 text-sm text-slate-700 dark:bg-orange-500/10 dark:text-slate-200">
                                    <span className="font-bold text-orange-700 dark:text-orange-300">Remarque : </span>{row.remarque}
                                </p>
                            ) : null}
                        </div>
                    </section>

                    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm dark:border-emerald-400/30 dark:bg-slate-900">
                        <div className="flex items-center justify-between gap-2 border-l-4 border-emerald-500 bg-emerald-50 px-3.5 py-2.5 dark:bg-emerald-500/10">
                            <div className="flex items-center gap-2">
                                <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Règlements ({reglements.length})</h4>
                            </div>
                            <span className="text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{formatMontant(row.montant_paye)}</span>
                        </div>
                        {reglements.length ? (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {reglements.map((r, index) => (
                                    <li key={r.id || index} className="flex items-center gap-3 px-3.5 py-2.5">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{index + 1}</span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatMontant(r.montant)}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{r.date_fr || 'Sans date'}</p>
                                        </div>
                                        {r.mode ? (
                                            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${MODE_TONES[r.mode] || MODE_TONES.autre}`}>{modeLabel(r.mode)}</span>
                                        ) : (
                                            <span className="shrink-0 text-[11px] text-slate-400">—</span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-3.5 py-4 text-sm italic text-slate-400 dark:text-slate-500">Aucun règlement enregistré.</p>
                        )}
                    </section>

                    <div className="flex items-center justify-between gap-2 pt-1">
                        <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                            <Paperclip className="h-4 w-4 text-orange-500" /> Pièces importées ({attachments.length})
                        </h4>
                        <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white shadow hover:bg-orange-400 ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
                            <Upload className="h-3.5 w-3.5 text-white" />
                            {uploading ? 'Import…' : 'Importer'}
                            <input
                                type="file"
                                multiple
                                accept={FILE_ACCEPT}
                                className="hidden"
                                onChange={(e) => {
                                    if (e.target.files?.length) onUpload(row, Array.from(e.target.files));
                                    e.target.value = '';
                                }}
                            />
                        </label>
                    </div>

                    {attachments.length ? (
                        attachments.map((item) => (
                            <div key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-700/80">
                                    <div className="flex min-w-0 items-center gap-2">
                                        {item.is_image ? (
                                            <ImageIcon className="h-4 w-4 shrink-0 text-orange-500 dark:text-orange-400" />
                                        ) : (
                                            <FileText className="h-4 w-4 shrink-0 text-[#1e3a5f] dark:text-sky-300" />
                                        )}
                                        <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{item.name}</span>
                                        <span className="shrink-0 text-[11px] text-slate-400">({formatSize(item.size)})</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <a
                                            href={item.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#1e3a5f] hover:bg-slate-50 dark:border-slate-600 dark:text-sky-300 dark:hover:bg-white/10"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5" /> Ouvrir
                                        </a>
                                        <a
                                            href={item.url}
                                            download={item.name}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-white/10"
                                        >
                                            <Download className="h-3.5 w-3.5" /> Télécharger
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteAttachment(row, item)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-rose-400/40 dark:text-rose-400 dark:hover:bg-rose-500/15"
                                            title="Supprimer la pièce"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                                {item.is_image ? (
                                    <div className="bg-slate-100 p-3 dark:bg-slate-950/60">
                                        <img src={item.url} alt={item.name} className="mx-auto max-h-[55vh] rounded-lg object-contain" />
                                    </div>
                                ) : item.is_pdf ? (
                                    <iframe src={item.url} title={item.name} className="h-[55vh] w-full bg-slate-100 dark:bg-slate-950" />
                                ) : null}
                            </div>
                        ))
                    ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center dark:border-slate-600">
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-100">Aucune pièce importée pour cette tâche.</p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Touchez « Importer » pour joindre un reçu, chèque, relevé ou fiche.</p>
                        </div>
                    )}
                </div>

                <div className="flex justify-end border-t border-slate-200 bg-white px-4 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                    <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                        Fermer
                    </button>
                </div>
            </div>
        </div>
    );
}

function PaymentModal({ row, onPaid, onClose }) {
    const reste = (Number(row.montant) || 0) - (Number(row.montant_paye) || 0);
    const reglements = row.reglements || [];
    const [date, setDate] = useState(todayIso);
    const [montant, setMontant] = useState(Math.max(reste, 0).toFixed(2));
    const [mode, setMode] = useState('especes');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const paid = parseAmount(montant);
    const resteApres = reste - paid;

    const submit = async (e) => {
        e.preventDefault();
        if (saving) return;
        if (paid <= 0) {
            setError('Saisissez un montant supérieur à 0.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await api.post(`/taches/${row.id}/reglements`, { date, montant: paid, mode });
            onPaid();
        } catch (err) {
            setError(err.response?.data?.message || "Impossible d'enregistrer le paiement.");
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
            <form
                onSubmit={submit}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl dark:border dark:border-slate-700 dark:bg-slate-900 sm:rounded-2xl"
                aria-label="Paiement"
            >
                <div className="flex items-start justify-between gap-2 border-b-2 border-emerald-500 bg-[#1e3a5f] px-4 py-3">
                    <div className="min-w-0">
                        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-white">
                            <Banknote className="h-5 w-5 text-emerald-300" /> Paiement — {row.reference}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-slate-200">{row.titre}</p>
                    </div>
                    <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Fermer">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {error ? (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">{error}</div>
                    ) : null}

                    <div className="grid grid-cols-3 gap-2 text-center">
                        {[
                            ['Montant', row.montant, 'text-slate-900 dark:text-white'],
                            ['Déjà payé', row.montant_paye, 'text-emerald-700 dark:text-emerald-300'],
                            ['Reste', reste, 'text-orange-700 dark:text-orange-300'],
                        ].map(([label, value, tone]) => (
                            <div key={label} className="min-w-0 rounded-xl bg-slate-100 px-2 py-2 dark:bg-slate-800">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
                                <p className={`mt-0.5 truncate text-sm font-bold tabular-nums ${tone}`}>{formatMontant(value)}</p>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                            <Field label="Montant à payer">
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    aria-label="Montant à payer"
                                    value={montant}
                                    onFocus={(e) => e.target.select()}
                                    onChange={(e) => setMontant(e.target.value)}
                                    onBlur={() => setMontant((v) => toFixedAmount(v))}
                                    className={amountInputClass}
                                />
                            </Field>
                        </div>
                        <Field label="Date">
                            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                        </Field>
                        <Field label="Mode">
                            <select value={mode} onChange={(e) => setMode(e.target.value)} className={inputClass}>
                                {MODES_REGLEMENT.map((m) => (
                                    <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                            </select>
                        </Field>
                    </div>

                    <p className={`rounded-lg px-3 py-2 text-sm font-semibold tabular-nums ${resteApres < -0.005 ? 'bg-red-50 text-red-700 dark:bg-rose-500/10 dark:text-rose-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>
                        {resteApres < -0.005
                            ? `Attention : ${formatMontant(-resteApres)} de plus que le montant dû`
                            : `Reste après ce paiement : ${formatMontant(resteApres)}`}
                    </p>

                    {reglements.length ? (
                        <div>
                            <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Règlements déjà enregistrés ({reglements.length})</p>
                            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-700 dark:border-slate-700">
                                {reglements.map((r, index) => (
                                    <li key={r.id || index} className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                                        <span>N°{index + 1} · {r.date_fr || 'Sans date'}{r.mode ? ` · ${modeLabel(r.mode)}` : ''}</span>
                                        <span className="font-bold tabular-nums text-slate-900 dark:text-white">{formatMontant(r.montant)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
                    <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                        Fermer
                    </button>
                    <button type="submit" disabled={saving} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60">
                        <Banknote className="h-4 w-4 text-white" /> {saving ? '…' : 'Payer'}
                    </button>
                </div>
            </form>
        </div>
    );
}

function TachesBell({ refreshKey, onSelect }) {
    const rootRef = useRef(null);
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);

    const loadRappels = useCallback(() => {
        api.get('/taches/rappels', { fresh: true })
            .then((r) => setItems(r.data.data ?? []))
            .catch(() => setItems([]));
    }, []);

    useEffect(() => {
        loadRappels();
    }, [loadRappels, refreshKey]);

    useEffect(() => {
        const timer = setInterval(loadRappels, 60000);
        window.addEventListener('focus', loadRappels);
        return () => {
            clearInterval(timer);
            window.removeEventListener('focus', loadRappels);
        };
    }, [loadRappels]);

    useEffect(() => {
        if (!open) return undefined;
        const onPointer = (event) => {
            if (!rootRef.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', onPointer);
        return () => document.removeEventListener('pointerdown', onPointer);
    }, [open]);

    const count = items.length;

    return (
        // Pas de `relative` ici : le menu se cale sur le header (sticky) pour ne pas sortir de l'écran.
        <div ref={rootRef}>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className={`relative flex items-center justify-center rounded-lg border border-white/30 p-2 hover:bg-white/10 ${count ? 'bell-due-blink' : ''}`}
                aria-label={count ? `${count} tâche${count > 1 ? 's' : ''} à exécuter sous 24 h` : 'Rappels des tâches'}
                title="Rappels : exécution sous 24 h"
            >
                <Bell className={`h-4 w-4 ${count ? 'text-amber-300' : 'text-white'}`} />
                {count > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-[18px] text-white">
                        {count > 9 ? '9+' : count}
                    </span>
                ) : null}
            </button>
            {open ? (
                <div className="absolute right-3 top-full z-50 mt-1 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1e3a5f] dark:text-sky-300">Exécution sous 24 h</p>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                        {count ? (
                            items.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                        setOpen(false);
                                        onSelect(item);
                                    }}
                                    className="block w-full border-b border-slate-100 px-4 py-2.5 text-left last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                                >
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.titre}</span>
                                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                            item.etat === 'aujourd_hui'
                                                ? 'bg-red-100 text-red-700 dark:bg-rose-500/20 dark:text-rose-300'
                                                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                        }`}>
                                            {item.etat === 'aujourd_hui' ? "Aujourd'hui" : 'Demain'}
                                        </span>
                                    </span>
                                    <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-300">
                                        {[item.reference, item.concerne, `Exé ${item.date_execution}`].filter(Boolean).join(' · ')}
                                    </span>
                                </button>
                            ))
                        ) : (
                            <p className="px-4 py-5 text-sm text-slate-600 dark:text-slate-300">Aucune tâche à exécuter dans les 24 h.</p>
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    );
}

export default function TachesPage() {
    const { user, logout } = useAuth();
    const { dark, toggle: toggleTheme } = useTheme();
    const [rappelsKey, setRappelsKey] = useState(0);
    const [period, setPeriod] = useState('mois');
    const [refDate, setRefDate] = useState(todayIso);
    const [rows, setRows] = useState([]);
    const [range, setRange] = useState({ from: '', to: '' });
    const [totals, setTotals] = useState({ montant_mois: 0, paye_mois: 0, solde_mois: 0, solde_annee: 0 });
    const [payRow, setPayRow] = useState(null);
    const [loading, setLoading] = useState(true);
    const [nextRef, setNextRef] = useState('TC-0001');
    const [panelOpen, setPanelOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [existingFiles, setExistingFiles] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [soldeTouched, setSoldeTouched] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [pageError, setPageError] = useState('');
    const [attachmentRowId, setAttachmentRowId] = useState(null);
    const [uploadingAttachment, setUploadingAttachment] = useState(false);
    const [attachmentError, setAttachmentError] = useState('');
    const formFileInputRef = useRef(null);
    const topImportInputRef = useRef(null);

    const attachmentRow = useMemo(
        () => rows.find((r) => r.id === attachmentRowId) || null,
        [rows, attachmentRowId]
    );

    const load = useCallback(() => {
        setLoading(true);
        setPageError('');
        api.get('/taches', { params: { period, date: refDate } })
            .then((r) => {
                setRows(r.data.data ?? []);
                setRange({ from: r.data.meta?.from || '', to: r.data.meta?.to || '' });
                setTotals({
                    montant_mois: r.data.meta?.montant_mois || 0,
                    paye_mois: r.data.meta?.paye_mois || 0,
                    solde_mois: r.data.meta?.solde_mois || 0,
                    solde_annee: r.data.meta?.solde_annee || 0,
                });
            })
            .catch(() => {
                setRows([]);
                setPageError('Impossible de charger les tâches.');
            })
            .finally(() => {
                setLoading(false);
                setRappelsKey((k) => k + 1);
            });
    }, [period, refDate]);

    const loadMeta = useCallback(() => {
        api.get('/taches/meta').then((r) => setNextRef(r.data?.next_ref || 'TC-0001')).catch(() => {});
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        loadMeta();
    }, [loadMeta]);

    const rangeLabel = useMemo(() => {
        if (!range.from) return '';
        if (range.from === range.to) return frDate(range.from);
        return `${frDate(range.from)} → ${frDate(range.to)}`;
    }, [range]);

    const onChange = (key, value) => {
        if (key === 'solde') setSoldeTouched(true);
        setForm((f) => {
            const next = { ...f, [key]: value };
            if ((key === 'montant' || key === 'montant_paye') && !soldeTouched) {
                const solde = parseAmount(next.montant) - parseAmount(next.montant_paye);
                next.solde = solde.toFixed(2);
            }
            return next;
        });
    };

    const onAmountBlur = (key) => {
        setForm((f) => {
            const next = { ...f, [key]: toFixedAmount(f[key]) };
            if ((key === 'montant' || key === 'montant_paye') && !soldeTouched) {
                next.solde = (parseAmount(next.montant) - parseAmount(next.montant_paye)).toFixed(2);
            }
            return next;
        });
    };

    const applyReglements = (update) => {
        setForm((f) => {
            const reglements = typeof update === 'function' ? update(f.reglements) : update;
            const paid = sumReglements(reglements);
            return {
                ...f,
                reglements,
                montant_paye: paid.toFixed(2),
                solde: (parseAmount(f.montant) - paid).toFixed(2),
            };
        });
    };

    // Saisie directe de « Mnt payé » : crée ou met à jour l'unique règlement.
    // À partir de deux règlements, le champ est un total en lecture seule.
    const onChangePaye = (value, format = false) => {
        setForm((f) => {
            if (f.reglements.length > 1) return f;
            const paid = parseAmount(value);
            const text = format ? toFixedAmount(value) : value;
            let reglements = f.reglements;
            if (reglements.length) {
                reglements = format && paid === 0 ? [] : [{ ...reglements[0], montant: text }];
            } else if (paid > 0) {
                reglements = [{ key: uid(), id: '', date: todayIso(), montant: text, mode: 'especes' }];
            }
            return {
                ...f,
                reglements,
                montant_paye: text,
                // Simple passage dans le champ : ne pas écraser un solde saisi à la main.
                solde: paid === parseAmount(f.montant_paye) ? f.solde : (parseAmount(f.montant) - paid).toFixed(2),
            };
        });
    };

    const onAddReglement = () => {
        applyReglements((list) => {
            const reste = parseAmount(form.montant) - sumReglements(list);
            return [...list, { key: uid(), id: '', date: todayIso(), montant: Math.max(reste, 0).toFixed(2), mode: 'especes' }];
        });
    };

    const onRemoveReglement = (key) => {
        applyReglements((list) => list.filter((r) => r.key !== key));
    };

    const onChangeReglement = (key, field, value, format = false) => {
        applyReglements((list) =>
            list.map((r) => (r.key === key ? { ...r, [field]: format ? toFixedAmount(value) : value } : r))
        );
    };

    const onAddFiles = (files) => {
        const mapped = files.map((file) => ({
            key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file,
        }));
        setNewFiles((prev) => [...prev, ...mapped]);
        if (files[0]) {
            const baseName = files[0].name.replace(/\.[^.]+$/, '');
            setForm((f) => (f.titre.trim() ? f : { ...f, titre: baseName }));
        }
    };

    const onTopImportFiles = (files) => {
        const baseName = files[0]?.name ? files[0].name.replace(/\.[^.]+$/, '') : '';
        setForm({ ...emptyForm, tache_date: todayIso(), titre: baseName });
        setExistingFiles([]);
        setNewFiles(
            files.map((file) => ({
                key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                file,
            }))
        );
        setSoldeTouched(false);
        setEditing(null);
        setError('');
        loadMeta();
        setPanelOpen(true);
    };

    const onRemoveExistingFile = (id) => {
        setExistingFiles((prev) => prev.filter((item) => item.id !== id));
    };

    const onRemoveNewFile = (key) => {
        setNewFiles((prev) => prev.filter((item) => item.key !== key));
    };

    const openAdd = () => {
        setForm({ ...emptyForm, tache_date: todayIso() });
        setExistingFiles([]);
        setNewFiles([]);
        setSoldeTouched(false);
        setEditing(null);
        setError('');
        loadMeta();
        setPanelOpen(true);
    };

    const openEdit = (row) => {
        let reglements = (row.reglements || []).map((r) => ({
            key: r.id || uid(),
            id: r.id || '',
            date: r.date || '',
            montant: toFixedAmount(r.montant),
            mode: r.mode || '',
        }));
        // Tâche saisie avant les règlements : son « Mnt payé » devient un premier règlement.
        if (!reglements.length && parseAmount(row.montant_paye) > 0) {
            reglements = [{ key: uid(), id: '', date: row.tache_date_raw || todayIso(), montant: toFixedAmount(row.montant_paye), mode: '' }];
        }
        setForm({
            reglements,
            tache_date: row.tache_date_raw || '',
            titre: row.titre || '',
            description: row.description || '',
            concerne: row.concerne || '',
            montant: toFixedAmount(row.montant),
            montant_paye: toFixedAmount(row.montant_paye),
            solde: toFixedAmount(row.solde),
            type: row.type || '',
            remarque: row.remarque || '',
            date_execution: row.date_execution_raw || '',
            date_encaissement: row.date_encaissement_raw || '',
        });
        setExistingFiles(row.attachments || []);
        setNewFiles([]);
        // Le solde reste automatique, sauf s'il avait été saisi à la main avec une autre valeur.
        setSoldeTouched(Math.abs(parseAmount(row.montant) - parseAmount(row.montant_paye) - parseAmount(row.solde)) > 0.005);
        setEditing(row);
        setError('');
        setPanelOpen(true);
    };

    const closePanel = () => {
        setPanelOpen(false);
        setEditing(null);
        setExistingFiles([]);
        setNewFiles([]);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        const payload = new FormData();
        payload.append('tache_date', form.tache_date);
        payload.append('titre', form.titre);
        payload.append('description', form.description || '');
        payload.append('concerne', form.concerne || '');
        payload.append('montant', String(parseAmount(form.montant)));
        payload.append('montant_paye', String(parseAmount(form.montant_paye)));
        payload.append(
            'reglements_json',
            JSON.stringify(
                form.reglements.map((r) => ({
                    ...(r.id ? { id: r.id } : {}),
                    date: r.date || null,
                    montant: parseAmount(r.montant),
                    mode: r.mode || null,
                }))
            )
        );
        payload.append('solde', String(parseAmount(form.solde)));
        payload.append('type', form.type || '');
        payload.append('remarque', form.remarque || '');
        payload.append('date_execution', form.date_execution || '');
        payload.append('date_encaissement', form.date_encaissement || '');
        newFiles.forEach(({ file }) => payload.append('files[]', file));

        try {
            if (editing) {
                payload.append('_method', 'PUT');
                payload.append('keep_files_sent', '1');
                existingFiles.forEach((item) => payload.append('keep_files[]', item.id));
                await api.post(`/taches/${editing.id}`, payload);
            } else {
                await api.post('/taches', payload);
            }
            closePanel();
            load();
            loadMeta();
        } catch (err) {
            setError(err.response?.data?.message || "Erreur lors de l'enregistrement");
        } finally {
            setSaving(false);
        }
    };

    const handleDirectUpload = async (row, files) => {
        setUploadingAttachment(true);
        setAttachmentError('');
        const payload = new FormData();
        files.forEach((file) => payload.append('files[]', file));
        try {
            const { data } = await api.post(`/taches/${row.id}/attachments`, payload);
            if (data?.data) {
                setRows((list) => list.map((r) => (r.id === row.id ? data.data : r)));
            } else {
                load();
            }
        } catch (err) {
            setAttachmentError(err.response?.data?.message || "Impossible d'importer le fichier.");
        } finally {
            setUploadingAttachment(false);
        }
    };

    const handleDeleteAttachment = async (row, item) => {
        if (!window.confirm(`Supprimer la pièce « ${item.name} » ?`)) return;
        setAttachmentError('');
        try {
            const { data } = await api.delete(`/taches/${row.id}/attachments/${item.id}`);
            if (data?.data) {
                setRows((list) => list.map((r) => (r.id === row.id ? data.data : r)));
            } else {
                load();
            }
        } catch {
            setAttachmentError('Impossible de supprimer cette pièce.');
        }
    };

    const changeStatut = async (row, statut) => {
        setRows((list) => list.map((r) => (r.id === row.id ? { ...r, statut } : r)));
        try {
            await api.patch(`/taches/${row.id}/statut`, { statut: statut || null });
            setRappelsKey((k) => k + 1);
        } catch {
            setRows((list) => list.map((r) => (r.id === row.id ? { ...r, statut: row.statut } : r)));
            setPageError('Impossible de modifier le statut.');
        }
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Supprimer la tâche ${row.reference} ?`)) return;
        try {
            await api.delete(`/taches/${row.id}`);
            if (attachmentRowId === row.id) setAttachmentRowId(null);
            load();
            loadMeta();
        } catch {
            setPageError('Impossible de supprimer cette tâche.');
        }
    };

    // Splash d'abord : le jeton reste valable jusqu'à la fin de /logout, sinon le 401 renverrait vers la connexion.
    const handleLogout = () => {
        exitAppCompletely();
        void logout().catch(() => {});
    };

    const goToTask = (item) => {
        setPeriod('jour');
        setRefDate(item.tache_date_raw || todayIso());
    };

    const monthLabel = `Mois ${refDate.slice(5, 7)}/${refDate.slice(0, 4)}`;

    const headers = [
        'Date', 'Réf', 'Titre', 'Description', 'Concerné(e)', 'Statut', 'Mnt', 'Mnt payé',
        'Solde', 'Type', 'Remarque', 'Date exécution', 'Date encaiss', 'Actions',
    ];

    return (
        <div className="min-h-[100dvh] bg-slate-100 text-slate-800 dark:bg-slate-950 dark:text-slate-100" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
            {panelOpen ? (
                <FormPanel
                    form={form}
                    nextRef={nextRef}
                    editingRef={editing?.reference || ''}
                    existingFiles={existingFiles}
                    newFiles={newFiles}
                    fileInputRef={formFileInputRef}
                    saving={saving}
                    error={error}
                    onChange={onChange}
                    onAmountBlur={onAmountBlur}
                    onChangePaye={onChangePaye}
                    onAddReglement={onAddReglement}
                    onRemoveReglement={onRemoveReglement}
                    onChangeReglement={onChangeReglement}
                    onAddFiles={onAddFiles}
                    onRemoveExistingFile={onRemoveExistingFile}
                    onRemoveNewFile={onRemoveNewFile}
                    onClose={closePanel}
                    onSubmit={handleSubmit}
                />
            ) : null}

            {attachmentRow ? (
                <AttachmentsModal
                    row={attachmentRow}
                    uploading={uploadingAttachment}
                    error={attachmentError}
                    onUpload={handleDirectUpload}
                    onDeleteAttachment={handleDeleteAttachment}
                    onClose={() => {
                        setAttachmentRowId(null);
                        setAttachmentError('');
                    }}
                />
            ) : null}

            {payRow ? (
                <PaymentModal
                    row={payRow}
                    onPaid={() => {
                        setPayRow(null);
                        load();
                    }}
                    onClose={() => setPayRow(null)}
                />
            ) : null}

            <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b-2 border-orange-500 bg-[#1e3a5f] px-4 py-3 text-white shadow">
                <div className="flex min-w-0 items-center gap-2.5">
                    <img src="/icons/icon-192.png" alt="" className="h-9 w-9 rounded-lg" draggable={false} />
                    <div className="min-w-0">
                        <h1 className="text-base font-bold leading-tight text-white">Tâches</h1>
                        <p className="truncate text-[11px] text-slate-200">{user?.name}</p>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                    <TachesBell refreshKey={rappelsKey} onSelect={goToTask} />
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="flex items-center justify-center rounded-lg border border-white/30 p-2 hover:bg-white/10"
                        title={dark ? 'Mode clair' : 'Mode sombre'}
                        aria-label={dark ? 'Mode clair' : 'Mode sombre'}
                    >
                        {dark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-sky-200" />}
                    </button>
                    <button type="button" onClick={handleLogout} className="flex items-center gap-1.5 rounded-lg border border-white/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10">
                        <LogOut className="h-3.5 w-3.5 text-orange-300" /> Déconnexion
                    </button>
                </div>
            </header>

            <main className="space-y-3 p-3 sm:p-4">
                <section className="grid gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700/80 md:flex md:flex-wrap md:items-center">
                    <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-slate-300 dark:border-slate-600 md:flex">
                        {PERIODS.map((p) => (
                            <button
                                key={p.value}
                                type="button"
                                onClick={() => setPeriod(p.value)}
                                className={`px-3.5 py-2.5 text-sm font-semibold transition md:py-2 ${
                                    period === p.value
                                        ? 'bg-[#1e3a5f] text-white dark:bg-orange-500 dark:text-white'
                                        : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700'
                                }`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setRefDate((d) => shiftDate(d, period, -1))}
                            className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-[#1e3a5f] hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 md:p-2"
                            aria-label="Période précédente"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <input
                            type="date"
                            value={refDate}
                            onChange={(e) => e.target.value && setRefDate(e.target.value)}
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center text-base font-semibold text-slate-900 outline-none focus:border-[#1e3a5f] dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:border-sky-400 dark:[color-scheme:dark] md:flex-none md:py-1.5 md:text-sm"
                        />
                        <button
                            type="button"
                            onClick={() => setRefDate((d) => shiftDate(d, period, 1))}
                            className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-[#1e3a5f] hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 md:p-2"
                            aria-label="Période suivante"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                    <p className="text-center text-xs font-semibold text-slate-600 dark:text-slate-300 md:text-left">{rangeLabel}</p>
                    <div className="grid grid-cols-[auto_1fr_1fr] gap-2 md:ml-auto md:flex md:items-center">
                        <button
                            type="button"
                            onClick={load}
                            disabled={loading}
                            className="flex items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-[#1e3a5f] hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 md:p-2"
                            title="Actualiser"
                        >
                            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3.5 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#25497a] dark:bg-sky-600 dark:hover:bg-sky-500 md:py-2" title="Importer un reçu, chèque, relevé, fiche…">
                            <Upload className="h-4 w-4 text-white" /> Importer
                            <input
                                ref={topImportInputRef}
                                type="file"
                                multiple
                                accept={FILE_ACCEPT}
                                className="hidden"
                                onChange={(e) => {
                                    if (e.target.files?.length) onTopImportFiles(Array.from(e.target.files));
                                    e.target.value = '';
                                }}
                            />
                        </label>
                        <button type="button" onClick={openAdd} className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-orange-400 md:py-2">
                            <Plus className="h-4 w-4 text-white" /> Ajouter
                        </button>
                    </div>
                </section>

                {pageError ? (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-600 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">{pageError}</div>
                ) : null}

                <section className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    {[
                        ['Total crédits', totals.montant_mois, 'text-[#1e3a5f] dark:text-white', monthLabel],
                        ['Total payé', totals.paye_mois, 'text-emerald-600 dark:text-emerald-400', monthLabel],
                        ['Solde actuel', totals.solde_mois, 'text-orange-600 dark:text-orange-400', monthLabel],
                        ['Solde total', totals.solde_annee, 'text-red-600 dark:text-rose-400', `Année ${refDate.slice(0, 4)}`],
                    ].map(([label, value, tone, scope]) => (
                        <div key={label} className="min-w-0 rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-sm dark:border-slate-700/80 sm:px-3">
                            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">{label}</p>
                            <p className={`truncate text-[15px] font-bold tabular-nums sm:text-base ${tone}`} title={formatMontant(value)}>{formatMontant(value)}</p>
                            <p className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">{scope}</p>
                        </div>
                    ))}
                </section>

                <section className="space-y-2.5 md:hidden">
                    {loading ? (
                        <div className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700/80 dark:text-slate-300">Chargement…</div>
                    ) : rows.length ? (
                        rows.map((row) => {
                            const info = statutInfo(row.statut);
                            const count = row.attachments?.length || 0;
                            return (
                                <article key={row.id} className={`overflow-hidden rounded-xl border-2 shadow-sm ${info ? info.card : 'border-slate-200 bg-white dark:border-slate-700/80'}`}>
                                    <div className="flex items-center justify-between gap-2 border-b border-black/10 bg-black/5 px-3 py-2 dark:border-white/10 dark:bg-black/25">
                                        <div className="flex min-w-0 items-center gap-2 text-xs">
                                            <span className="font-mono font-bold text-[#1e3a5f] dark:text-sky-300">{row.reference}</span>
                                            <span className="text-slate-400 dark:text-slate-500">•</span>
                                            <span className="font-semibold text-slate-600 dark:text-slate-200">{row.tache_date || '—'}</span>
                                        </div>
                                        <select
                                            value={row.statut || ''}
                                            onChange={(e) => changeStatut(row, e.target.value)}
                                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-base font-semibold outline-none ${info ? info.tone : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'}`}
                                            aria-label="Statut"
                                        >
                                            <option value="" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-white">Statut</option>
                                            {STATUTS.map((s) => (
                                                <option key={s.value} value={s.value} className="bg-white text-slate-900 dark:bg-slate-800 dark:text-white">{s.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-2 px-3 py-2.5">
                                        <div>
                                            <p className="text-sm font-bold leading-snug text-slate-900 dark:text-white">{row.titre}</p>
                                            {row.description ? (
                                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{row.description}</p>
                                            ) : null}
                                        </div>

                                        <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-black/10 bg-white/60 p-2 text-center dark:border-white/10 dark:bg-black/25">
                                            <div className="min-w-0">
                                                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Mnt</p>
                                                <p className="truncate text-xs font-bold tabular-nums text-[#1e3a5f] dark:text-white">{formatMontant(row.montant)}</p>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                                                    Mnt payé{row.reglements?.length ? ` · ${row.reglements.length} règl.` : ''}
                                                </p>
                                                <p className="truncate text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{formatMontant(row.montant_paye)}</p>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Solde</p>
                                                <p className="truncate text-xs font-bold tabular-nums text-orange-600 dark:text-orange-400">{formatMontant(row.solde)}</p>
                                            </div>
                                        </div>

                                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                                            {[
                                                ['Concerné(e)', row.concerne],
                                                ['Type', row.type],
                                                ['Date exé', row.date_execution],
                                                ['Date encaiss', row.date_encaissement],
                                            ].map(([label, value]) => (
                                                <div key={label} className="min-w-0">
                                                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</dt>
                                                    <dd className="truncate font-semibold text-slate-800 dark:text-slate-100">{value || '—'}</dd>
                                                </div>
                                            ))}
                                            {row.remarque ? (
                                                <div className="col-span-2 min-w-0">
                                                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Remarque</dt>
                                                    <dd className="font-semibold text-slate-800 dark:text-slate-100">{row.remarque}</dd>
                                                </div>
                                            ) : null}
                                        </dl>
                                    </div>

                                    <div className="grid grid-cols-5 border-t border-black/10 dark:border-white/10">
                                        <button type="button" onClick={() => setAttachmentRowId(row.id)} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-sky-700 hover:bg-sky-50 active:bg-sky-100 dark:text-sky-300 dark:hover:bg-white/5 dark:active:bg-white/10">
                                            <span className="relative">
                                                <Eye className="h-4 w-4" />
                                                {count > 0 ? (
                                                    <span className="absolute -right-2.5 -top-1.5 rounded-full bg-orange-500 px-1 text-[9px] leading-tight text-white">{count}</span>
                                                ) : null}
                                            </span>
                                            Voir
                                        </button>
                                        <button type="button" onClick={() => setPayRow(row)} className="flex flex-col items-center gap-0.5 border-l border-slate-200 py-2 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50 active:bg-emerald-100 dark:border-slate-700/80 dark:text-emerald-300 dark:hover:bg-white/5 dark:active:bg-white/10">
                                            <Banknote className="h-4 w-4" /> Payer
                                        </button>
                                        <button type="button" onClick={() => openEdit(row)} className="flex flex-col items-center gap-0.5 border-l border-slate-200 py-2 text-[10px] font-semibold text-amber-600 hover:bg-amber-50 active:bg-amber-100 dark:border-slate-700/80 dark:text-amber-400 dark:hover:bg-white/5 dark:active:bg-white/10">
                                            <Pencil className="h-4 w-4" /> Modifier
                                        </button>
                                        <button type="button" onClick={() => openPdf(row)} className="flex flex-col items-center gap-0.5 border-l border-slate-200 py-2 text-[10px] font-semibold text-orange-600 hover:bg-orange-50 active:bg-orange-100 dark:border-slate-700/80 dark:text-orange-400 dark:hover:bg-white/5 dark:active:bg-white/10">
                                            <FileText className="h-4 w-4" /> PDF
                                        </button>
                                        <button type="button" onClick={() => handleDelete(row)} className="flex flex-col items-center gap-0.5 border-l border-slate-200 py-2 text-[10px] font-semibold text-red-600 hover:bg-red-50 active:bg-red-100 dark:border-slate-700/80 dark:text-rose-400 dark:hover:bg-white/5 dark:active:bg-white/10">
                                            <Trash2 className="h-4 w-4" /> Supprimer
                                        </button>
                                    </div>
                                </article>
                            );
                        })
                    ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-600 dark:text-slate-300">
                            Aucune tâche sur cette période
                        </div>
                    )}
                </section>

                <section className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 md:block">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1580px] text-sm">
                            <thead>
                                <tr className="border-b-2 border-orange-500 bg-[#1e3a5f]">
                                    {headers.map((h) => (
                                        <th key={h} className="whitespace-nowrap px-3 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-white">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 dark:text-slate-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan={headers.length} className="px-4 py-10 text-center text-slate-500 dark:text-slate-300">Chargement…</td>
                                    </tr>
                                ) : rows.length ? (
                                    rows.map((row) => {
                                        const info = statutInfo(row.statut);
                                        const count = row.attachments?.length || 0;
                                        return (
                                            <tr key={row.id} className={info ? info.tr : 'hover:bg-orange-50/40'}>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-center">{row.tache_date || '—'}</td>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-center font-mono text-xs font-semibold text-[#1e3a5f] dark:text-sky-300">{row.reference}</td>
                                                <td className="max-w-[160px] truncate px-3 py-2.5 text-center font-semibold text-slate-900 dark:text-white" title={row.titre}>{row.titre}</td>
                                                <td className="max-w-[200px] truncate px-3 py-2.5 text-center text-slate-600 dark:text-slate-300" title={row.description || ''}>{row.description || '—'}</td>
                                                <td className="px-3 py-2.5 text-center">{row.concerne || '—'}</td>
                                                <td className="px-3 py-2.5 text-center">
                                                    <select
                                                        value={row.statut || ''}
                                                        onChange={(e) => changeStatut(row, e.target.value)}
                                                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold outline-none ${info ? info.tone : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'}`}
                                                    >
                                                        <option value="" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-white">—</option>
                                                        {STATUTS.map((s) => (
                                                            <option key={s.value} value={s.value} className="bg-white text-slate-900 dark:bg-slate-800 dark:text-white">{s.label}</option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-[#1e3a5f] dark:text-white">{formatMontant(row.montant)}</td>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">{formatMontant(row.montant_paye)}</td>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-right font-bold text-orange-600 tabular-nums dark:text-orange-400">{formatMontant(row.solde)}</td>
                                                <td className="px-3 py-2.5 text-center">{row.type || '—'}</td>
                                                <td className="max-w-[180px] truncate px-3 py-2.5 text-center text-slate-600 dark:text-slate-300" title={row.remarque || ''}>{row.remarque || '—'}</td>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-center">{row.date_execution || '—'}</td>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-center">{row.date_encaissement || '—'}</td>
                                                <td className="px-3 py-2.5">
                                                    <div className="flex items-center justify-center gap-0.5">
                                                        <button
                                                            type="button"
                                                            title={count > 0 ? `Voir les pièces importées (${count})` : 'Voir les pièces importées'}
                                                            aria-label="Voir"
                                                            onClick={() => setAttachmentRowId(row.id)}
                                                            className="relative rounded-lg p-1.5 text-sky-700 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-white/10"
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                            {count > 0 ? (
                                                                <span className="absolute -right-0.5 -top-0.5 min-w-[14px] rounded-full bg-orange-500 px-1 text-center text-[9px] font-bold leading-[14px] text-white">{count}</span>
                                                            ) : null}
                                                        </button>
                                                        <button type="button" title="Payer / ajouter un règlement" aria-label="Payer" onClick={() => setPayRow(row)} className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-white/10">
                                                            <Banknote className="h-4 w-4" />
                                                        </button>
                                                        <button type="button" title="Modifier" onClick={() => openEdit(row)} className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-white/10">
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        <button type="button" title="PDF" onClick={() => openPdf(row)} className="rounded-lg p-1.5 text-orange-600 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-white/10">
                                                            <FileText className="h-4 w-4" />
                                                        </button>
                                                        <button type="button" title="Supprimer" onClick={() => handleDelete(row)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-rose-400 dark:hover:bg-white/10">
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={headers.length} className="px-4 py-10 text-center text-slate-500 dark:text-slate-300">Aucune tâche sur cette période</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>
        </div>
    );
}
