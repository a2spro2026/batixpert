import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Shield, X, Ban, CheckCircle2, RefreshCw, Eye, Pencil, Printer, Trash2,
} from 'lucide-react';
import api from '../lib/api';
import {
    ACCESS_ACTIONS,
    actionPerm,
    allAuthorizationPerms,
    authorizationRows,
    authorizationSections,
} from '../config/authorizationMenu';
import { usePageVisibility, PageVisibilityHeader } from '../components/PageVisibility';
import { useAuth } from '../contexts/AuthContext';

const STAFF_MATRIX = { sections: authorizationSections, rows: authorizationRows(), perms: allAuthorizationPerms() };

// Partenaire : uniquement ses propres sections, avec les actions utiles à chaque page.
function partnerMatrix(sections) {
    const rows = sections.flatMap((section) => section.children.map((child) => ({ ...child, sectionId: section.id })));
    const perms = rows.flatMap((row) => row.actions.map((a) => actionPerm(row.perm, a)));
    return { sections, rows, perms };
}

const ACTION_ICONS = {
    voir: Eye,
    saisir: Pencil,
    imprimer: Printer,
    supprimer: Trash2,
};

export default function UserAuthorizationsPage() {
    const navigate = useNavigate();
    const { user: authUser, refreshUser } = useAuth();
    const [searchParams] = useSearchParams();
    const partnerParam = Number(searchParams.get('partner_id')) || null;
    const urlUserId = partnerParam ? `p-${partnerParam}` : (Number(searchParams.get('user_id')) || null);
    const [partnerSections, setPartnerSections] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedId, setSelectedId] = useState(urlUserId);
    const [checkedUserIds, setCheckedUserIds] = useState(new Set());
    const [selectedPerms, setSelectedPerms] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const visibility = usePageVisibility({ actions: true, kpi: false, filters: false });

    const load = useCallback(() => {
        setLoading(true);
        api.get('/user-authorizations')
            .then((r) => {
                const rows = r.data.data ?? [];
                setPartnerSections(r.data.meta?.partner_sections ?? []);
                setUsers(rows);
                setSelectedId((current) => {
                    if (urlUserId && rows.some((u) => u.id === urlUserId)) {
                        return urlUserId;
                    }
                    return current ?? rows[0]?.id ?? null;
                });
            })
            .catch(() => setUsers([]))
            .finally(() => setLoading(false));
    }, [urlUserId]);

    useEffect(() => {
        load();
    }, [load]);

    const selectedUser = useMemo(
        () => users.find((u) => u.id === selectedId) || null,
        [users, selectedId],
    );

    const checkedUsers = useMemo(
        () => users.filter((u) => checkedUserIds.has(u.id)),
        [users, checkedUserIds],
    );

    const allUsersChecked = users.length > 0 && users.every((u) => checkedUserIds.has(u.id));
    const someUsersChecked = users.some((u) => checkedUserIds.has(u.id));

    const toggleUserCheck = (userId, event) => {
        event?.stopPropagation();
        setCheckedUserIds((prev) => {
            const next = new Set(prev);
            if (next.has(userId)) next.delete(userId);
            else next.add(userId);
            return next;
        });
    };

    const toggleAllUsers = () => {
        setCheckedUserIds((prev) => {
            if (users.every((u) => prev.has(u.id))) {
                return new Set();
            }
            return new Set(users.map((u) => u.id));
        });
    };

    useEffect(() => {
        if (urlUserId) setSelectedId(urlUserId);
    }, [urlUserId]);

    useEffect(() => {
        if (!selectedUser) {
            setSelectedPerms(new Set());
            return;
        }
        setSelectedPerms(new Set(selectedUser.permissions || []));
        setMessage('');
        setError('');
    }, [selectedUser]);

    const partners = useMemo(() => partnerMatrix(partnerSections), [partnerSections]);
    const matrix = selectedUser?.is_partner ? partners : STAFF_MATRIX;
    const ALL_PERMS = matrix.perms;
    const MATRIX_ROWS = matrix.rows;

    const pageActions = (basePerm) => MATRIX_ROWS.find((r) => r.perm === basePerm)?.actions || ACCESS_ACTIONS.map((a) => a.key);
    const pageActionSlugs = (basePerm) => pageActions(basePerm).map((a) => actionPerm(basePerm, a));

    const toggleAction = (basePerm, actionKey, sectionPerm) => {
        const slug = actionPerm(basePerm, actionKey);
        setSelectedPerms((prev) => {
            const next = new Set(prev);
            if (next.has(slug)) {
                next.delete(slug);
                if (actionKey === 'voir') {
                    pageActionSlugs(basePerm).forEach((p) => next.delete(p));
                }
            } else {
                next.add(slug);
                next.add(actionPerm(basePerm, 'voir'));
                if (sectionPerm) next.add(sectionPerm);
            }
            return next;
        });
    };

    const togglePageAll = (basePerm, sectionPerm) => {
        const slugs = pageActionSlugs(basePerm);
        const allOn = slugs.every((p) => selectedPerms.has(p));
        setSelectedPerms((prev) => {
            const next = new Set(prev);
            slugs.forEach((p) => {
                if (allOn) next.delete(p);
                else next.add(p);
            });
            if (!allOn && sectionPerm) next.add(sectionPerm);
            return next;
        });
    };

    const toggleSectionAll = (section) => {
        const targets = section.children?.length
            ? section.children.map((c) => c.perm)
            : [section.perm];
        const slugs = [
            section.perm,
            ...targets.flatMap((base) => pageActionSlugs(base)),
        ].filter(Boolean);
        const allOn = slugs.every((p) => selectedPerms.has(p));
        setSelectedPerms((prev) => {
            const next = new Set(prev);
            slugs.forEach((p) => {
                if (allOn) next.delete(p);
                else next.add(p);
            });
            return next;
        });
    };

    const allSelected = ALL_PERMS.length > 0 && ALL_PERMS.every((p) => selectedPerms.has(p));
    const someSelected = ALL_PERMS.some((p) => selectedPerms.has(p));

    const toggleSelectAll = () => {
        setSelectedPerms((prev) => {
            if (ALL_PERMS.every((p) => prev.has(p))) return new Set();
            return new Set(ALL_PERMS);
        });
    };

    const handleValidate = async () => {
        if (!selectedUser) return;
        setSaving(true);
        setError('');
        setMessage('');
        try {
            const r = await api.put(selectedUser.is_partner ? `/partners/${selectedUser.partner_id}/authorizations` : `/users/${selectedUser.id}/authorizations`, {
                permissions: [...selectedPerms],
            });
            const updated = r.data.data;
            if (updated) {
                setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            }
            if (updated?.id && authUser?.id && Number(updated.id) === Number(authUser.id) && refreshUser) {
                await refreshUser();
            }
            setSelectedId(null);
            setSelectedPerms(new Set());
            setMessage(r.data.message || 'Autorisations enregistrées.');
        } catch (err) {
            setError(err.response?.data?.message || 'Enregistrement impossible.');
        } finally {
            setSaving(false);
        }
    };

    const handleSuspend = async () => {
        const targets = checkedUsers.length > 0 ? checkedUsers : (selectedUser ? [selectedUser] : []);
        if (!targets.length) return;

        const activeCount = targets.filter((u) => u.is_active).length;
        const suspendedCount = targets.length - activeCount;
        const actionLabel = checkedUsers.length > 1
            ? (activeCount > 0 && suspendedCount > 0
                ? `Modifier le statut de ${targets.length} utilisateurs`
                : activeCount > 0
                    ? `Suspendre ${activeCount} utilisateur(s)`
                    : `Réactiver ${suspendedCount} utilisateur(s)`)
            : (targets[0].is_active ? 'Suspendre' : 'Réactiver');

        const names = targets.map((u) => u.name).join(', ');
        if (!window.confirm(`${actionLabel} ?\n\n${names}`)) return;

        setSaving(true);
        setError('');
        try {
            const results = await Promise.all(
                targets.map((u) => api.patch(u.is_partner ? `/partners/${u.partner_id}/suspend` : `/users/${u.id}/suspend`)),
            );
            setMessage(results[results.length - 1]?.data?.message || 'Statut mis à jour.');
            setCheckedUserIds(new Set());
            load();
        } catch (err) {
            setError(err.response?.data?.message || 'Action impossible.');
        } finally {
            setSaving(false);
        }
    };

    const rowsBySection = useMemo(() => {
        const map = new Map();
        MATRIX_ROWS.forEach((row) => {
            if (!map.has(row.sectionId)) map.set(row.sectionId, []);
            map.get(row.sectionId).push(row);
        });
        return map;
    }, [MATRIX_ROWS]);

    return (
        <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-3">
            <PageVisibilityHeader
                title={(
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Shield className="w-5 h-5 text-brand-navy dark:text-orange-400" />
                        Autorisations
                    </h1>
                )}
                visibility={visibility}
            />

            {visibility.showActions && (
                <div className="shrink-0 flex flex-wrap gap-2">
                    <button type="button" onClick={load} disabled={loading} className="btn-secondary text-xs">
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        Actualiser
                    </button>
                </div>
            )}

            {(message || error) && (
                <div className={`shrink-0 px-4 py-2.5 rounded-xl text-sm border ${error ? 'bg-red-50 text-red-700 border-red-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                    {error || message}
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-[minmax(280px,340px)_minmax(0,1fr)] gap-3 flex-1 min-h-0">
                {/* Utilisateurs */}
                <div className="glass-card min-h-0 flex flex-col overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60">
                    <div className="px-4 py-3 bg-[#1e3a5f] border-b-2 border-brand-orange flex items-center justify-between gap-2 shrink-0">
                        <h3 className="text-sm font-bold text-white uppercase tracking-wide">Utilisateurs</h3>
                        {checkedUsers.length > 0 && (
                            <span className="text-[10px] font-semibold text-white/80 uppercase tracking-wide">
                                {checkedUsers.length} sél.
                            </span>
                        )}
                    </div>
                    <div className="flex-1 min-h-0 overflow-auto">
                        <table className="w-full text-sm">
                            <thead className="sticky top-0 z-10">
                                <tr className="bg-[#1e3a5f]">
                                    <th className="px-2 py-2.5 text-center w-10 border-b-2 border-brand-orange">
                                        <input
                                            type="checkbox"
                                            checked={allUsersChecked}
                                            ref={(el) => {
                                                if (el) el.indeterminate = !allUsersChecked && someUsersChecked;
                                            }}
                                            onChange={toggleAllUsers}
                                            className="rounded border-white/40 text-brand-orange focus:ring-brand-orange"
                                            title="Tout sélectionner"
                                        />
                                    </th>
                                    {['Nom', 'Statut', 'État'].map((h) => (
                                        <th key={h} className="px-2 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white text-center border-b-2 border-brand-orange">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {loading ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Chargement…</td></tr>
                                ) : users.length ? users.map((row) => (
                                    <tr
                                        key={row.id}
                                        onClick={() => setSelectedId(row.id)}
                                        className={`cursor-pointer transition-colors ${selectedId === row.id
                                            ? 'bg-orange-50 dark:bg-orange-900/20'
                                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}
                                    >
                                        <td className="px-2 py-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                                            <input
                                                type="checkbox"
                                                checked={checkedUserIds.has(row.id)}
                                                onChange={(e) => toggleUserCheck(row.id, e)}
                                                className="rounded border-slate-300 text-brand-navy focus:ring-brand-navy"
                                            />
                                        </td>
                                        <td className="px-2 py-2.5 text-center font-medium text-slate-800 dark:text-white">
                                            <div className="leading-tight">
                                                <div>{row.name}</div>
                                                <div className="text-[10px] font-mono text-slate-400">{row.is_partner ? `#${row.partner_id}` : `#${row.id}`}</div>
                                            </div>
                                        </td>
                                        <td className="px-2 py-2.5 text-center text-xs text-slate-600 dark:text-slate-300">{row.statut_label || row.statut}</td>
                                        <td className="px-2 py-2.5 text-center">
                                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${row.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'}`}>
                                                {row.is_active ? 'Actif' : 'Suspendu'}
                                            </span>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Aucun utilisateur</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Matrice d'accès */}
                {selectedUser ? (
                    <div className="glass-card min-h-0 flex flex-col overflow-hidden shadow-card border border-slate-200/60 dark:border-slate-700/60">
                        <div className="shrink-0 px-4 py-3 bg-[#1e3a5f] border-b-2 border-brand-orange flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                                Accès — {selectedUser.name}
                            </h3>
                            <div className="flex items-center gap-3">
                                <label className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-white/90">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        ref={(el) => {
                                            if (el) el.indeterminate = !allSelected && someSelected;
                                        }}
                                        onChange={toggleSelectAll}
                                        className="rounded border-white/40 text-brand-orange focus:ring-brand-orange"
                                    />
                                    Tout
                                </label>
                                <span className="text-[10px] text-white/70 tabular-nums">
                                    {selectedPerms.size} / {ALL_PERMS.length}
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 min-h-0 overflow-auto">
                            <table className="w-full text-sm min-w-[640px]">
                                <thead className="sticky top-0 z-10">
                                    <tr className="bg-[#1e3a5f]">
                                        <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white text-left border-b-2 border-brand-orange min-w-[180px]">
                                            Page
                                        </th>
                                        <th className="px-2 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white text-center border-b-2 border-brand-orange w-14">
                                            Tout
                                        </th>
                                        {ACCESS_ACTIONS.map((action) => {
                                            const Icon = ACTION_ICONS[action.key];
                                            return (
                                                <th key={action.key} className="px-2 py-2.5 text-center border-b-2 border-brand-orange w-[88px]">
                                                    <div className="inline-flex flex-col items-center gap-0.5 text-white">
                                                        <Icon className="w-3.5 h-3.5 text-orange-300" />
                                                        <span className="text-[9px] font-bold uppercase tracking-wide">{action.label}</span>
                                                    </div>
                                                </th>
                                            );
                                        })}
                                    </tr>
                                </thead>
                                <tbody>
                                    {matrix.sections.map((section) => {
                                        const sectionRows = rowsBySection.get(section.id) || [];
                                        if (!sectionRows.length) return null;
                                        const sectionSlugs = [
                                            section.perm,
                                            ...sectionRows.flatMap((r) => pageActionSlugs(r.perm)),
                                        ].filter(Boolean);
                                        const sectionAll = sectionSlugs.every((p) => selectedPerms.has(p));

                                        return (
                                            <Fragment key={section.id}>
                                                <tr className="bg-slate-100/90 dark:bg-slate-800/80">
                                                    <td colSpan={2 + ACCESS_ACTIONS.length} className="px-3 py-2">
                                                        <label className="inline-flex items-center gap-2 cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={sectionAll}
                                                                onChange={() => toggleSectionAll(section)}
                                                                className="rounded border-slate-300 text-brand-navy focus:ring-brand-navy"
                                                            />
                                                            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-navy dark:text-orange-400">
                                                                {section.label}
                                                            </span>
                                                        </label>
                                                    </td>
                                                </tr>
                                                {sectionRows.map((row) => {
                                                    const pageSlugs = pageActionSlugs(row.perm);
                                                    const pageAll = pageSlugs.every((p) => selectedPerms.has(p));
                                                    const pageSome = pageSlugs.some((p) => selectedPerms.has(p));
                                                    return (
                                                        <tr
                                                            key={row.perm}
                                                            className="border-b border-slate-100 dark:border-slate-800 hover:bg-blue-50/30 dark:hover:bg-slate-800/40"
                                                        >
                                                            <td className="px-3 py-2 text-left text-xs font-medium text-slate-800 dark:text-slate-100">
                                                                {row.label}
                                                            </td>
                                                            <td className="px-2 py-2 text-center">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={pageAll}
                                                                    ref={(el) => {
                                                                        if (el) el.indeterminate = !pageAll && pageSome;
                                                                    }}
                                                                    onChange={() => togglePageAll(row.perm, row.sectionPerm)}
                                                                    className="rounded border-slate-300 text-brand-navy focus:ring-brand-navy"
                                                                    title="Tous les accès de la page"
                                                                />
                                                            </td>
                                                            {ACCESS_ACTIONS.map((action) => {
                                                                const slug = actionPerm(row.perm, action.key);
                                                                const checked = selectedPerms.has(slug);
                                                                if (!pageActions(row.perm).includes(action.key)) {
                                                                    return <td key={action.key} className="px-2 py-2 text-center text-slate-300 dark:text-slate-600">—</td>;
                                                                }
                                                                return (
                                                                    <td key={action.key} className="px-2 py-2 text-center">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={checked}
                                                                            onChange={() => toggleAction(row.perm, action.key, row.sectionPerm)}
                                                                            className={`rounded border-slate-300 focus:ring-brand-navy ${
                                                                                action.key === 'supprimer'
                                                                                    ? 'text-red-600'
                                                                                    : action.key === 'imprimer'
                                                                                        ? 'text-slate-600'
                                                                                        : action.key === 'saisir'
                                                                                            ? 'text-emerald-600'
                                                                                            : 'text-brand-navy'
                                                                            }`}
                                                                            title={`${action.label} — ${row.label}`}
                                                                        />
                                                                    </td>
                                                                );
                                                            })}
                                                        </tr>
                                                    );
                                                })}
                                            </Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {visibility.showActions && (
                            <div className="shrink-0 flex flex-wrap items-center justify-end gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                                <button type="button" onClick={handleValidate} disabled={saving} className="btn-primary text-xs">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Valider
                                </button>
                                <button type="button" onClick={handleSuspend} disabled={saving || (!checkedUsers.length && !selectedUser)} className="btn-secondary text-xs">
                                    <Ban className="w-3.5 h-3.5" />
                                    {checkedUsers.length > 1
                                        ? `Suspendre (${checkedUsers.length})`
                                        : checkedUsers.length === 1
                                            ? (checkedUsers[0].is_active ? 'Suspendre' : 'Réactiver')
                                            : (selectedUser?.is_active ? 'Suspendre' : 'Réactiver')}
                                </button>
                                <button type="button" onClick={() => navigate('/configuration/utilisateurs')} className="btn-muted text-xs">
                                    <X className="w-3.5 h-3.5" />
                                    Fermer
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="glass-card flex items-center justify-center text-sm text-slate-400 border border-slate-200/60 dark:border-slate-700/60">
                        Sélectionnez un utilisateur
                    </div>
                )}
            </div>
        </div>
    );
}
