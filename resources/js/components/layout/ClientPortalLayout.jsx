import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Suspense } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LEGACY_PORTAL_VISIBLE, PARTNER_SECTIONS, partnerCan } from '../../config/partnerMenu';
import { PageFallback, prefetchRoute } from '../../routes/lazyPages';
import { ClipboardList, Banknote, Scale, ScrollText, LogOut, Moon, Sun, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { clearAuthSessionLocal, exitAppCompletely, tryNativeClose } from '../../lib/appGate';
import WelcomeGreeting from '../WelcomeGreeting';

const tabs = [
    { to: '/portal', end: true, label: 'Mes bons de vente', icon: ClipboardList, perm: 'portal.orders' },
    { to: '/portal/reglements', end: false, label: 'Mes règlements', icon: Banknote, perm: 'portal.payments' },
    { to: '/portal/balance', end: false, label: 'Ma balance', icon: Scale, perm: 'portal.balance' },
    { to: '/portal/releve', end: false, label: 'Mon relevé', icon: ScrollText, perm: 'portal.releve' },
];

const tabClass = (active) =>
    `inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wide whitespace-nowrap border transition-colors ${
        active
            ? 'bg-brand-navy text-white border-brand-navy dark:bg-orange-500 dark:border-orange-500'
            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-orange/50'
    }`;

export default function ClientPortalLayout() {
    const { user, logout, refreshUser } = useAuth();
    const { pathname } = useLocation();
    const sections = PARTNER_SECTIONS
        .map((section) => ({ ...section, pages: section.pages.filter((page) => partnerCan(user, page.perm)) }))
        .filter((section) => section.pages.length);
    const activeSection = sections.find((section) => section.pages.some((page) => page.to === pathname));
    const widthClass = pathname === '/portal/stock' ? 'max-w-[1800px]' : 'max-w-6xl';
    const { dark, toggle } = useTheme();
    const refreshHandlerRef = useRef(null);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        const html = document.documentElement;
        const body = document.body;
        const root = document.getElementById('root');
        const prev = {
            htmlOverflow: html.style.overflow,
            bodyOverflow: body.style.overflow,
            htmlHeight: html.style.height,
            bodyHeight: body.style.height,
            htmlOverscroll: html.style.overscrollBehavior,
            bodyOverscroll: body.style.overscrollBehavior,
            rootHeight: root?.style.height || '',
            rootOverflow: root?.style.overflow || '',
        };

        html.style.overflow = 'hidden';
        body.style.overflow = 'hidden';
        html.style.height = '100%';
        body.style.height = '100%';
        html.style.overscrollBehavior = 'none';
        body.style.overscrollBehavior = 'none';
        if (root) {
            root.style.height = '100%';
            root.style.overflow = 'hidden';
        }

        return () => {
            html.style.overflow = prev.htmlOverflow;
            body.style.overflow = prev.bodyOverflow;
            html.style.height = prev.htmlHeight;
            body.style.height = prev.bodyHeight;
            html.style.overscrollBehavior = prev.htmlOverscroll;
            body.style.overscrollBehavior = prev.bodyOverscroll;
            if (root) {
                root.style.height = prev.rootHeight;
                root.style.overflow = prev.rootOverflow;
            }
        };
    }, []);

    const setRefreshHandler = useCallback((fn) => {
        refreshHandlerRef.current = typeof fn === 'function' ? fn : null;
    }, []);

    const portalApi = useMemo(() => ({
        setRefreshHandler,
        setRefreshing,
    }), [setRefreshHandler]);

    const handleRefresh = () => {
        void refreshUser().catch(() => {});
        refreshHandlerRef.current?.();
    };

    const handleLogout = () => {
        tryNativeClose();
        clearAuthSessionLocal();
        exitAppCompletely();
        void logout().catch(() => {});
    };

    return (
        <div className="fixed inset-0 z-0 flex flex-col overflow-hidden overscroll-none bg-slate-50 dark:bg-slate-950 print:hidden">
            <WelcomeGreeting />
            <header className="shrink-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className={`${widthClass} mx-auto px-3 sm:px-4 py-3 flex items-center justify-between gap-3`}>
                    <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-brand-orange">Espace partenaire</p>
                        <h1 className="text-sm sm:text-base font-bold text-brand-navy dark:text-white truncate">{user?.name || 'Client'}</h1>
                        {(user?.city || user?.phone) && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{[user.city, user.phone].filter(Boolean).join(' · ')}</p>
                        )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={toggle}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                            title={dark ? 'Mode clair' : 'Mode sombre'}
                            aria-label={dark ? 'Mode clair' : 'Mode sombre'}
                        >
                            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
                        </button>
                        <button
                            type="button"
                            onClick={handleRefresh}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800"
                            title="Actualiser"
                            aria-label="Actualiser"
                        >
                            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                        </button>
                        <button
                            type="button"
                            onPointerDown={tryNativeClose}
                            onClick={handleLogout}
                            className="p-2 rounded-xl text-red-600 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40"
                            title="Se déconnecter"
                            aria-label="Se déconnecter"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
                {sections.length ? (
                    <nav aria-label="Sections" className={`${widthClass} mx-auto px-3 sm:px-4 pb-3 flex gap-1.5 sm:gap-2 overflow-x-auto overscroll-x-contain`}>
                        {sections.map(({ id, label, icon: Icon, pages }) => (
                            <Link
                                key={id}
                                to={pages[0].to}
                                aria-current={activeSection?.id === id ? 'page' : undefined}
                                onMouseEnter={() => prefetchRoute(pages[0].to)}
                                className={`${tabClass(activeSection?.id === id)} flex-1 sm:flex-none`}
                            >
                                <Icon className="hidden sm:block w-4 h-4" />
                                {label}
                            </Link>
                        ))}
                    </nav>
                ) : null}
                {activeSection && !activeSection.single ? (
                    <nav aria-label={`Sous-menus ${activeSection.label}`} className={`${widthClass} mx-auto px-3 sm:px-4 pb-3 -mt-1 flex gap-1.5 sm:gap-2 overflow-x-auto overscroll-x-contain`}>
                        {activeSection.pages.map(({ to, label, icon: Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                className={({ isActive }) =>
                                    `flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold uppercase whitespace-nowrap border transition-colors ${
                                        isActive
                                            ? 'bg-orange-50 text-orange-700 border-orange-400 dark:bg-orange-500/15 dark:text-orange-300'
                                            : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                                    }`
                                }
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {label}
                            </NavLink>
                        ))}
                    </nav>
                ) : null}
                {LEGACY_PORTAL_VISIBLE ? (
                <nav className="max-w-6xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto overscroll-x-contain">
                    {tabs.filter((tab) => user?.permissions?.includes(tab.perm)).map(({ to, end, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            onMouseEnter={() => prefetchRoute(to)}
                            onFocus={() => prefetchRoute(to)}
                            onTouchStart={() => prefetchRoute(to)}
                            className={({ isActive }) =>
                                `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wide whitespace-nowrap border transition-colors ${
                                    isActive
                                        ? 'bg-brand-navy text-white border-brand-navy'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-orange/50'
                                }`
                            }
                        >
                            <Icon className="w-4 h-4" />
                            {label}
                        </NavLink>
                    ))}
                </nav>
                ) : null}
            </header>

            <main className={`flex-1 min-h-0 ${widthClass} w-full mx-auto px-3 sm:px-4 pt-3 pb-3 flex flex-col overflow-hidden`}>
                <Suspense fallback={<PageFallback />}><Outlet context={portalApi} /></Suspense>
            </main>
        </div>
    );
}
