import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, LogOut, Plus } from 'lucide-react';
import { navigation } from '../../config/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { SidebarBrand } from '../Logo';
import { getPageTitle } from '../../lib/pageMeta';
import { prefetchRoute } from '../../routes/lazyPages';

const DEFAULT_OPEN_SECTIONS = new Set(['fournisseurs', 'clients']);

const sectionColors = {
    fournisseurs: 'from-amber-500/20 to-orange-600/10',
    clients: 'from-blue-500/20 to-cyan-600/10',
    facturation: 'from-indigo-500/20 to-blue-700/10',
    stock: 'from-emerald-500/20 to-teal-600/10',
    chantiers: 'from-yellow-500/20 to-amber-600/10',
    personnel: 'from-violet-500/20 to-purple-600/10',
    monetaire: 'from-rose-500/20 to-pink-600/10',
    configuration: 'from-slate-400/20 to-slate-600/10',
};

function NavIcon({ icon: Icon, active, size = 'md' }) {
    const sizeClass = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
    const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

    return (
        <span
            className={`sidebar-icon-wrap flex items-center justify-center rounded-lg shrink-0 ${sizeClass} ${
                active
                    ? 'bg-white/25 shadow-inner'
                    : 'bg-white/5'
            }`}
        >
            <Icon className={`${iconSize} ${active ? 'text-white' : 'text-blue-200'}`} strokeWidth={2} />
        </span>
    );
}

function NavChildItem({ child, onClose, index }) {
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
                <div className="sidebar-child-item flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-blue-200/60">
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
                className={`relative flex items-stretch overflow-hidden rounded-lg transition-all duration-300 ${
                    sideActive ? 'bg-brand-orange/15 ring-1 ring-brand-orange/40' : 'hover:bg-white/5'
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
                                : 'text-blue-200/90 hover:text-white'
                        }`
                    }
                    title={child.label}
                >
                    {({ isActive }) => (
                        <>
                            {(isActive || sideActive) && (
                                <motion.span
                                    layoutId="sidebar-child-indicator"
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-brand-orange sidebar-active-indicator"
                                />
                            )}
                            <child.icon
                                className={`sidebar-child-icon w-4 h-4 shrink-0 ${
                                    isActive || sideActive ? 'text-brand-orange' : 'opacity-70 group-hover:opacity-100'
                                }`}
                                strokeWidth={1.75}
                            />
                            <span className="truncate">{child.label}</span>
                            {isActive && !sideActive && (
                                <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-orange shrink-0"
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
                    className={`flex w-8 shrink-0 items-center justify-center border-l border-white/10 transition ${
                        sideActive
                            ? 'bg-brand-orange text-white'
                            : canOpen
                                ? 'text-blue-100/80 hover:bg-brand-orange hover:text-white'
                                : 'cursor-not-allowed text-blue-200/30'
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
                        : 'text-blue-100 hover:bg-white/10 hover:text-white hover:translate-x-0.5'
                }`
            }
        >
            {({ isActive }) => (
                <>
                    {isActive && (
                        <motion.span
                            layoutId="sidebar-main-indicator"
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-white/80 sidebar-active-indicator"
                        />
                    )}
                    <NavIcon icon={item.icon} active={isActive} />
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
    const accent = sectionColors[group.id] || 'from-white/10 to-white/5';

    if (group.disabled) {
        return (
            <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                className="mb-1 opacity-40 pointer-events-none select-none"
                title="Section indisponible"
            >
                <div className="sidebar-nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-blue-100/50 bg-slate-800/25 border border-white/5">
                    <NavIcon icon={group.icon} active={false} />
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
                        `sidebar-nav-item flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                            isActive
                                ? 'sidebar-nav-active text-white'
                                : 'text-blue-100 hover:bg-white/10 hover:text-white hover:translate-x-0.5'
                        }`
                    }
                >
                    {({ isActive }) => (
                        <>
                            {isActive && (
                                <motion.span
                                    layoutId="sidebar-main-indicator"
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-white/80 sidebar-active-indicator"
                                />
                            )}
                            <NavIcon icon={group.icon} active={isActive} />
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
                        ? `sidebar-section-open text-white bg-gradient-to-r ${accent}`
                        : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
            >
                <NavIcon icon={group.icon} active={isChildActive || open} />
                <span className="flex-1 text-left truncate">{group.label}</span>
                <motion.span
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="flex items-center justify-center w-6 h-6 rounded-md bg-white/5"
                >
                    <ChevronDown className="w-3.5 h-3.5 opacity-80" />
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
                        <div className="mt-1.5 ml-4 pl-3 border-l-2 sidebar-tree-line space-y-0.5 py-1">
                            {visibleChildren.map((child, i) => (
                                <NavChildItem key={child.to} child={child} onClose={onClose} index={i} />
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
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const pageTitle = getPageTitle(pathname);
    const visibleNav = navigation
        .map((item) => {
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

    const handleLogout = async () => {
        await logout();
        onClose?.();
        navigate('/login');
    };

    return (
        <aside
            className={`sidebar-panel ${
                mobile ? 'fixed inset-y-0 left-0 z-[60] flex w-72 max-w-[85vw] bg-slate-900 lg:hidden' : 'hidden lg:flex lg:w-72 lg:sticky lg:top-0'
            } flex-col h-[100dvh] text-white shrink-0`}
        >
            {/* Décor fond */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-brand-orange/10 blur-3xl" />
                <div className="absolute bottom-32 -left-10 w-32 h-32 rounded-full bg-blue-500/10 blur-3xl" />
            </div>

            {/* Logo + Tableau de bord — fixés en haut */}
            <div className="relative shrink-0 z-10 border-b border-white/10 bg-slate-900/40 backdrop-blur-md">
                <div className="p-4 pb-3">
                    <SidebarBrand pageTitle={pageTitle} />
                </div>
                {dashboardItem && (
                    <div className="px-3 pb-3">
                        <DashboardLink item={dashboardItem} onClose={onClose} />
                    </div>
                )}
            </div>

            {/* Menus déroulants — zone scrollable */}
            <nav className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3">
                <div className="space-y-1">
                    {menuGroups.map((group, i) => (
                        <NavGroup key={group.id} group={group} onClose={onClose} index={i} can={can} />
                    ))}
                </div>
            </nav>

            {/* Déconnexion — fixé en bas */}
            <div className="relative shrink-0 p-4 border-t border-white/10 bg-slate-900/40 backdrop-blur-md z-10">
                <motion.button
                    type="button"
                    onClick={handleLogout}
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    className="sidebar-nav-item w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-red-200 hover:text-white hover:bg-red-500/20 border border-red-500/20 hover:border-red-400/40 transition-all duration-300"
                >
                    <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-500/15 shrink-0">
                        <LogOut className="w-4 h-4" strokeWidth={2} />
                    </span>
                    <span className="flex-1 text-left">Se déconnecter</span>
                </motion.button>
            </div>
        </aside>
    );
}
