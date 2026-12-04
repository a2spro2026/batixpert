import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const START_YEAR = 2025;

export function exerciceYears(now = new Date()) {
    const end = now.getFullYear();
    const years = [];
    for (let year = end; year >= START_YEAR; year -= 1) years.push(year);
    return years;
}

export function currentExercice() {
    return String(new Date().getFullYear());
}

export function monthOptionsForExercice(exercice) {
    const year = Number(exercice) || new Date().getFullYear();
    const options = [{ value: '', label: 'Tous les mois' }];
    for (let month = 0; month < 12; month += 1) {
        const d = new Date(year, month, 1);
        const value = `${year}-${String(month + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        options.push({ value, label: label.charAt(0).toUpperCase() + label.slice(1) });
    }
    return options;
}

export default function ExercicePills({ value, onChange, tone = 'light' }) {
    const [open, setOpen] = useState(false);
    const [menuPos, setMenuPos] = useState(null);
    const rootRef = useRef(null);
    const menuRef = useRef(null);
    const light = tone === 'light';
    const active = String(value || currentExercice());
    const years = exerciceYears();

    useEffect(() => {
        if (!open || !rootRef.current) {
            setMenuPos(null);
            return undefined;
        }
        const place = () => {
            const rect = rootRef.current.getBoundingClientRect();
            const width = Math.max(rect.width, 160);
            const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
            setMenuPos({ top: rect.bottom + 6, left, width });
        };
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => {
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;
        const onPointer = (event) => {
            if (rootRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
            setOpen(false);
        };
        const onKey = (event) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={rootRef} className="relative inline-flex">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${
                    light
                        ? 'border-white/40 bg-white/15 text-white hover:bg-white/25'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand-navy dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                }`}
                aria-expanded={open}
                aria-haspopup="listbox"
            >
                <span className="uppercase tracking-wider text-[10px] opacity-80">Exercice</span>
                <span>{active}</span>
                <span className="text-[10px]">{open ? '▲' : '▼'}</span>
            </button>
            {open && menuPos && createPortal(
                <ul
                    ref={menuRef}
                    role="listbox"
                    style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, width: menuPos.width }}
                    className="z-[80] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-600 dark:bg-slate-800"
                >
                    {years.map((year) => {
                        const selected = active === String(year);
                        const label = year === new Date().getFullYear() ? `${year} · actuel` : String(year);
                        return (
                            <li key={year}>
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={selected}
                                    onClick={() => {
                                        onChange(String(year));
                                        setOpen(false);
                                    }}
                                    className={`flex w-full items-center px-3 py-2 text-left text-xs font-semibold ${
                                        selected
                                            ? 'bg-brand-navy text-white'
                                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    {label}
                                </button>
                            </li>
                        );
                    })}
                </ul>,
                document.body,
            )}
        </div>
    );
}
