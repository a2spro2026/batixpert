import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, ChevronDown, LogOut, Plus } from 'lucide-react';
import { navigation } from '../../config/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { SidebarBrand } from '../Logo';
import { getPageTitle } from '../../lib/pageMeta';
import { prefetchRoute } from '../../routes/lazyPages';
import { exitAppCompletely, tryNativeClose } from '../../lib/appGate';

const DEFAULT_OPEN_SECTIONS = new Set(['fournisseurs', 'clients']);

/** Teintes alignées sur les cartes KPI du dashboard (bleu / vert / violet / orange…). */
const sectionColors = {
    fournisseurs: {
        open: 'border-orange-500/35 bg-gradient-to-br from-orange-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-orange-400 to-orange-700',
        glow: 'shadow-orange-500/25',
        accent: 'text-orange-300',
        bar: 'bg-orange-400',
        ring: 'ring-orange-400/40',
        soft: 'bg-orange-500/15 ring-1 ring-orange-400/35',
        plus: 'bg-orange-500 text-white',
    },
    clients: {
        open: 'border-blue-500/35 bg-gradient-to-br from-blue-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-blue-400 to-blue-700',
        glow: 'shadow-blue-500/25',
        accent: 'text-sky-300',
        bar: 'bg-sky-400',
        ring: 'ring-sky-400/40',
        soft: 'bg-blue-500/15 ring-1 ring-sky-400/35',
        plus: 'bg-sky-500 text-white',
    },
    facturation: {
        open: 'border-indigo-500/35 bg-gradient-to-br from-indigo-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-indigo-400 to-indigo-700',
        glow: 'shadow-indigo-500/25',
        accent: 'text-indigo-300',
        bar: 'bg-indigo-400',
        ring: 'ring-indigo-400/40',
        soft: 'bg-indigo-500/15 ring-1 ring-indigo-400/35',
        plus: 'bg-indigo-500 text-white',
    },
    stock: {
        open: 'border-emerald-500/35 bg-gradient-to-br from-emerald-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-emerald-400 to-emerald-700',
        glow: 'shadow-emerald-500/25',
        accent: 'text-emerald-300',
        bar: 'bg-emerald-400',
        ring: 'ring-emerald-400/40',
        soft: 'bg-emerald-500/15 ring-1 ring-emerald-400/35',
        plus: 'bg-emerald-500 text-white',
    },
    chantiers: {
        open: 'border-amber-500/35 bg-gradient-to-br from-amber-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-amber-400 to-amber-600',
        glow: 'shadow-amber-500/25',
        accent: 'text-amber-300',
        bar: 'bg-amber-400',
        ring: 'ring-amber-400/40',
        soft: 'bg-amber-500/15 ring-1 ring-amber-400/35',
        plus: 'bg-amber-500 text-white',
    },
    personnel: {
        open: 'border-violet-500/35 bg-gradient-to-br from-violet-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-violet-400 to-violet-700',
        glow: 'shadow-violet-500/25',
        accent: 'text-violet-300',
        bar: 'bg-violet-400',
        ring: 'ring-violet-400/40',
        soft: 'bg-violet-500/15 ring-1 ring-violet-400/35',
        plus: 'bg-violet-500 text-white',
    },
    monetaire: {
        open: 'border-rose-500/35 bg-gradient-to-br from-rose-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-rose-400 to-rose-700',
        glow: 'shadow-rose-500/25',
        accent: 'text-rose-300',
        bar: 'bg-rose-400',
        ring: 'ring-rose-400/40',
        soft: 'bg-rose-500/15 ring-1 ring-rose-400/35',
        plus: 'bg-rose-500 text-white',
    },
    configuration: {
        open: 'border-slate-500/35 bg-gradient-to-br from-slate-500/15 via-slate-900/40 to-slate-950/60',
        chip: 'from-slate-400 to-slate-600',
        glow: 'shadow-slate-500/20',
        accent: 'text-slate-300',
        bar: 'bg-slate-400',
        ring: 'ring-slate-400/40',
        soft: 'bg-slate-500/15 ring-1 ring-slate-400/35',
        plus: 'bg-slate-500 text-white',
    },
};

const defaultSectionTone = sectionColors.configuration;

function NavIcon({ icon: Icon, active, size = 'md', chip = 'from-sky-400 to-blue-700' }) {
    const sizeClass = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
    const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

    return (
        <span
            className={`sidebar-icon-wrap flex items-center justify-center rounded-xl shrink-0 ${sizeClass} ${
                active ? `bg-gradient-to-br ${chip} text-white shadow-md` : 'text-sky-200/90'
            }`}
        >
            <Icon className={`${iconSize}`} strokeWidth={2.1} />
        </span>
    );
}

function NavChildItem({ child, onClose, index, tone = defaultSectionTone }) {
    const { panes, openSide, canAddPane } = useWorkspace();
    const sideActive = panes.some((pane) => pane.path.split('?')[0] === child.to);
    const canOpen = canAddPane && !sideActive;

    if (child.disabled) {
        return (
            <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04, duration: 0.25 }}
                className="opacity-40 pointer-events-none select-none"
                title="Sous-menu indisponible"
                aria-disabled="true"
            >
                <div className="sidebar-child-item flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-slate-400">
                    <child.icon className="sidebar-child-icon w-4 h-4 shrink-0 opacity-70" strokeWidth={1.75} />
                    <span className="truncate">{child.label}</span>
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.04, duration: 0.25 }}
            className="group/nav"
        >
            <div
                className={`relative flex items-stretch overflow-hidden rounded-xl border border-transparent transition-all duration-300 ${
                    sideActive ? tone.soft : 'hover:bg-white/[0.04] hover:border-slate-600/40'
                }`}
            >
                <NavLink
                    to={child.to}
                    onMouseEnter={() => prefetchRoute(child.to)}
                    onFocus={() => prefetchRoute(child.to)}
                    onClick={() => onClose?.()}
                    className={({ isActive }) =>
                        `sidebar-child-item group relative flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium transition-all duration-300 ${
                            isActive
                                ? 'sidebar-child-active text-white'
                                : 'text-slate-300/90 hover:text-white'
                        }`
                    }
                    title={child.label}
                >
                    {({ isActive }) => (
                        <>
                            {(isActive || sideActive) && (
                                <motion.span
                                    layoutId="sidebar-child-indicator"
                                    className={`absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full sidebar-active-indicator ${tone.bar}`}
                                />
                            )}
                            <span className={`flex h-6 w-6 items-center justify-center rounded-lg shrink-0 ${
                                isActive || sideActive
                                    ? `bg-gradient-to-br ${tone.chip} text-white shadow-sm ${tone.glow}`
                                    : 'bg-slate-800/80 text-slate-400 group-hover:text-sky-200'
                            }`}>
                                <child.icon className="sidebar-child-icon w-3.5 h-3.5" strokeWidth={2} />
                            </span>
                            <span className="truncate">{child.label}</span>
                            {isActive && !sideActive && (
                                <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className={`ml-auto w-1.5 h-1.5 rounded-full shrink-0 ${tone.bar}`}
                                />
                            )}
                        </>
                    )}
                </NavLink>
                <button
                    type="button"
                    disabled={!canOpen && !sideActive}
                    onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (!canOpen) return;
                        openSide(child.to);
                    }}
                    className={`flex w-8 shrink-0 items-center justify-center border-l border-slate-600/40 transition ${
                        sideActive
                            ? tone.plus
                            : canOpen
                                ? 'text-slate-300 hover:bg-sky-500/90 hover:text-white'
                                : 'cursor-not-allowed text-slate-600'
                    }`}
                    title={
                        sideActive
                            ? 'Déjà ouverte en fenêtre'
                            : canOpen
                                ? `Ouvrir « ${child.label} » dans une nouvelle fenêtre`
                                : 'Maximum 4 fenêtres'
                    }
                    aria-label={`Ouvrir ${child.label} en fenêtre`}
                >
                    {sideActive ? (
                        <span className="text-[9px] font-bold uppercase">OK</span>
                    ) : (
                        <Plus className="h-4 w-4" strokeWidth={2.5} />
                    )}
                </button>
            </div>
        </motion.div>
    );
}

function DashboardLink({ item, onClose }) {
    return (
        <NavLink
            to={item.to}
            end
            onMouseEnter={() => prefetchRoute(item.to)}
            onFocus={() => prefetchRoute(item.to)}
            onClick={() => onClose?.()}
            className={({ isActive }) =>
                `sidebar-nav-item relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    isActive
                        ? 'sidebar-nav-active text-white'
                        : 'text-slate-300 border border-slate-700/50 bg-slate-900/40 hover:border-sky-500/30 hover:bg-sky-500/10 hover:text-white'
                }`
            }
        >
            {({ isActive }) => (
                <>
                    {isActive && (
                        <motion.span
                            layoutId="sidebar-main-indicator"
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full sidebar-active-indicator"
                        />
                    )}
                    <NavIcon icon={item.icon} active={isActive} chip="from-sky-400 to-blue-700" />
                    <span>{item.label}</span>
                </>
            )}
        </NavLink>
    );
}

function NavGroup({ group, onClose, index, can }) {
    const location = useLocation();
    // Voir page par page : le parent ne débloque plus tous les enfants.
    const visibleChildren = group.children?.filter((c) => can(c.perm)) ?? [];
    const isChildActive = !group.disabled && visibleChildren.some(
        (c) => location.pathname === c.to || location.pathname.startsWith(c.to + '/')
    );
    const [open, setOpen] = useState(() => isChildActive || DEFAULT_OPEN_SECTIONS.has(group.id));
    const tone = sectionColors[group.id] || defaultSectionTone;

    if (group.disabled) {
        return (
            <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                className="mb-1 opacity-40 pointer-events-none select-none"
                title="Section indisponible"
            >
                <div className="sidebar-nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 bg-slate-900/40 border border-slate-700/50">
                    <NavIcon icon={group.icon} active={false} chip={tone.chip} />
                    <span className="flex-1 text-left truncate">{group.label}</span>
                </div>
            </motion.div>
        );
    }

    if (group.to) {
        return (
            <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
            >
                <NavLink
                    to={group.to}
                    end
                    onMouseEnter={() => prefetchRoute(group.to)}
                    onFocus={() => prefetchRoute(group.to)}
                    onClick={onClose}
                    className={({ isActive }) =>
                        `sidebar-nav-item relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                            isActive
                                ? 'sidebar-nav-active text-white'
                                : 'text-slate-300 border border-slate-700/50 bg-slate-900/30 hover:border-sky-500/30 hover:bg-sky-500/10 hover:text-white'
                        }`
                    }
                >
                    {({ isActive }) => (
                        <>
                            {isActive && (
                                <motion.span
                                    layoutId="sidebar-main-indicator"
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full sidebar-active-indicator"
                                />
                            )}
                            <NavIcon icon={group.icon} active={isActive} chip={tone.chip} />
                            <span>{group.label}</span>
                        </>
                    )}
                </NavLink>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
            className="mb-1"
        >
            <motion.button
                type="button"
                onClick={() => setOpen(!open)}
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
                className={`sidebar-nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    isChildActive || open
                        ? `sidebar-section-open text-white ${tone.open}`
                        : 'text-slate-300 border border-slate-700/40 bg-slate-900/25 hover:border-slate-500/50 hover:bg-slate-800/40 hover:text-white'
                }`}
            >
                <NavIcon icon={group.icon} active={isChildActive || open} chip={tone.chip} />
                <span className="flex-1 text-left truncate">{group.label}</span>
                <motion.span
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className={`flex items-center justify-center w-6 h-6 rounded-lg border border-slate-600/50 bg-slate-900/60 ${tone.accent}`}
                >
                    <ChevronDown className="w-3.5 h-3.5 opacity-90" />
                </motion.span>
            </motion.button>

            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                        className="overflow-hidden"
                    >
                        <div className="mt-1.5 ml-3 pl-3 border-l-2 border-sky-500/30 space-y-0.5 py-1">
                            {visibleChildren.map((child, i) => (
                                <NavChildItem key={child.to} child={child} onClose={onClose} index={i} tone={tone} />
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

export default function Sidebar({ mobile, onClose }) {
    const { can, logout } = useAuth();
    const { pathname } = useLocation();
    const pageTitle = getPageTitle(pathname);
    const visibleNav = navigation
        .map((item) => {
            // Tableau de bord : reste un bouton fixe en haut (enfants gérés à part).
            if (item.id === 'dashboard') {
                return can(item.perm) || can('nav.interaction.frequentation') ? item : null;
            }
            if (item.children) {
                const children = item.children.filter((c) => can(c.perm));
                if (!children.length) return null;
                return { ...item, children };
            }
            return can(item.perm) ? item : null;
        })
        .filter(Boolean);
    const dashboardItem = visibleNav.find((item) => item.id === 'dashboard');
    const menuGroups = visibleNav.filter((item) => item.id !== 'dashboard');

    const handleLogout = () => {
        // Close au geste, purge session tout de suite (évite que la vitrine croie être connectée).
        tryNativeClose();
        try {
            sessionStorage.removeItem('batixpert_token');
            sessionStorage.removeItem('batixpert_user');
            sessionStorage.removeItem('batixpert_statut');
        } catch {
            /* ignore */
        }
        exitAppCompletely();
        onClose?.();
        void logout().catch(() => {});
    };

    return (
        <aside
            className={`sidebar-panel ${
                mobile ? 'fixed inset-y-0 left-0 z-[60] flex w-72 max-w-[85vw] lg:hidden' : 'hidden lg:flex lg:w-72 lg:sticky lg:top-0'
            } flex-col h-[100dvh] text-white shrink-0`}
        >
            {/* Décor fond — mêmes lueurs que le dashboard */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-24 -right-16 w-48 h-48 rounded-full bg-sky-500/15 blur-3xl" />
                <div className="absolute top-1/3 -left-12 w-40 h-40 rounded-full bg-violet-500/12 blur-3xl" />
                <div className="absolute bottom-24 right-0 w-36 h-36 rounded-full bg-emerald-500/10 blur-3xl" />
            </div>

            {/* Logo + Tableau de bord — fixés en haut */}
            <div className="relative shrink-0 z-10 border-b border-slate-700/60 bg-slate-950/55 backdrop-blur-md">
                <div className="p-4 pb-3">
                    <SidebarBrand pageTitle={pageTitle} />
                </div>
                {dashboardItem && (
                    <div className="px-3 pb-3 space-y-1.5">
                        <DashboardLink
                            item={{ to: dashboardItem.to || '/', label: dashboardItem.label, icon: dashboardItem.icon }}
                            onClose={onClose}
                        />
                        {can('nav.interaction.frequentation') && (
                            <DashboardLink
                                item={{
                                    to: '/interaction/frequentation',
                                    label: 'Fréquentation',
                                    icon: BarChart3,
                                }}
                                onClose={onClose}
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Menus déroulants — zone scrollable */}
            <nav className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3">
                <div className="space-y-1.5">
                    {menuGroups.map((group, i) => (
                        <NavGroup key={group.id} group={group} onClose={onClose} index={i} can={can} />
                    ))}
                </div>
            </nav>

            {/* Déconnexion — fixé en bas */}
            <div className="relative shrink-0 p-4 border-t border-slate-700/60 bg-slate-950/55 backdrop-blur-md z-10">
                <motion.button
                    type="button"
                    onClick={handleLogout}
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    className="sidebar-nav-item w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-rose-200 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 hover:border-rose-400/45 shadow-[0_0_18px_-8px_rgba(244,63,94,0.55)] transition-all duration-300"
                >
                    <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-md shadow-rose-500/30 shrink-0">
                        <LogOut className="w-4 h-4" strokeWidth={2} />
                    </span>
                    <span className="flex-1 text-left">Se déconnecter</span>
                </motion.button>
            </div>
        </aside>
    );
}
