import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense } from 'react';
import { BonAchatsPage, BonExecutionListPage, BonVentesPage, ChantiersPage, ChargesPage, ChauffeursPage, AppInstallPage, ClientBalancePage, ClientRelancePage, ProspectionPage, InteractionFrequentationPage, ClientRelevePage, Dashboard, DevisFormPage, DevisListPage, FactureAchatsPage, FactureVentesPage, FicheClientPage, FicheFournisseurPage, FicheProduitPage, GenericListPage, ModulePage, PartnersPage, PortalBalancePage, PortalOrdersPage, PortalPaymentsPage, PortalRelevePage, PartnerGestionPage, ReglementClientPage, ReglementFactureVentePage, ReglementFournisseurPage, SupplierAnalysisPage, ProfitabilityPage, StockMouvementsPage, SupplierBalancePage, SupplierRelevePage, SupplierReliquatPage, TachesPage, TransactionsPage, UserAuthorizationsPage, UsersPage, PageFallback } from './routes/lazyPages';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import { firstAllowedPath } from './lib/access';
import { guard } from './components/RequirePerm';
import ClientPortalLayout from './components/layout/ClientPortalLayout';
import AppSplash from './components/AppSplash';
import { LEGACY_PORTAL_VISIBLE, PARTNER_PAGES, partnerCan } from './config/partnerMenu';

function AuthSpinner() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
            <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin" />
        </div>
    );
}

function ProtectedRoute({ children }) {
    const { user, loading, isClientPortal } = useAuth();
    if (loading) return <AuthSpinner />;
    if (!user) return <Navigate to="/login" replace />;
    if (isClientPortal) return <Navigate to="/portal" replace />;
    return children;
}

function HomeRoute() {
    const { can, loading } = useAuth();
    if (loading) return null;
    if (can('nav.dashboard')) return <Dashboard />;
    const fallback = firstAllowedPath(can);
    if (fallback && fallback !== '/') return <Navigate to={fallback} replace />;
    return (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-sm text-slate-500">
            Aucune page autorisée. Contactez l&apos;administrateur.
        </div>
    );
}

function PortalScreen({ perm, children }) {
    const { user } = useAuth();
    if (user?.permissions?.includes(perm)) return children;
    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-sm text-slate-500">
            Cette section n&apos;est pas autorisée pour ce partenaire.
        </div>
    );
}

function PortalHome() {
    const { user } = useAuth();
    const first = PARTNER_PAGES.find((page) => partnerCan(user, page.perm));
    if (first) return <Navigate to={first.to} replace />;
    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-sm text-slate-500 dark:text-slate-300">
            Aucune section autorisée. Contactez l&apos;administrateur.
        </div>
    );
}

function ClientPortalRoute({ children }) {
    const { user, loading, isClientPortal } = useAuth();
    if (loading) return <AuthSpinner />;
    if (!user) return <Navigate to="/login" replace />;
    if (!isClientPortal) return <Navigate to="/" replace />;
    return children;
}

const employeeCols = [
    { key: 'matricule', label: 'Matricule' },
    { key: 'name', label: 'Nom', render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'position', label: 'Poste' },
    { key: 'monthly_salary', label: 'Salaire', render: (r) => `${r.monthly_salary}` },
    { key: 'status', label: 'Statut' },
];

function TachesRoute({ children }) {
    const { user, loading, isClientPortal } = useAuth();
    if (loading) return <AuthSpinner />;
    if (!user) return <Navigate to="/taches/login" replace />;
    if (isClientPortal) return <Navigate to="/portal" replace />;
    return children;
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/taches/login" element={<Login redirectTo="/taches" heading="Connexion — Tâches" />} />
            <Route path="/taches" element={<TachesRoute><TachesPage /></TachesRoute>} />
            <Route path="/portal" element={<ClientPortalRoute><ClientPortalLayout /></ClientPortalRoute>}>
                {LEGACY_PORTAL_VISIBLE ? (
                    <>
                        <Route index element={<PortalScreen perm="portal.orders"><PortalOrdersPage /></PortalScreen>} />
                        <Route path="reglements" element={<PortalScreen perm="portal.payments"><PortalPaymentsPage /></PortalScreen>} />
                        <Route path="balance" element={<PortalScreen perm="portal.balance"><PortalBalancePage /></PortalScreen>} />
                        <Route path="releve" element={<PortalScreen perm="portal.releve"><PortalRelevePage /></PortalScreen>} />
                    </>
                ) : (
                    <>
                        <Route index element={<PortalHome />} />
                        <Route path="*" element={<Navigate to="/portal" replace />} />
                    </>
                )}
                {PARTNER_PAGES.map((page) => (
                    <Route
                        key={page.path}
                        path={page.path}
                        element={<PortalScreen perm={page.perm}><PartnerGestionPage key={page.path} page={page} /></PortalScreen>}
                    />
                ))}
            </Route>
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route index element={<HomeRoute />} />

                {/* Fournisseur */}
                <Route path="fournisseurs/fiches" element={guard('nav.fournisseurs.fiches', <FicheFournisseurPage />)} />
                <Route path="fournisseurs/bons-achats" element={guard('nav.fournisseurs.bons-achats', <BonAchatsPage />)} />
                <Route path="fournisseurs/balance" element={guard('nav.fournisseurs.balance', <SupplierBalancePage />)} />
                <Route path="fournisseurs/releve-compte" element={guard('nav.fournisseurs.releve-compte', <SupplierRelevePage />)} />
                <Route path="fournisseurs/etat-reliquat" element={guard('nav.fournisseurs.etat-reliquat', <SupplierReliquatPage />)} />
                <Route path="fournisseurs/analyse-financiere" element={guard('nav.fournisseurs.analyse-financiere', <SupplierAnalysisPage />)} />

                {/* Client */}
                <Route path="clients/fiches" element={guard('nav.clients.fiches', <FicheClientPage />)} />
                <Route path="clients/bons-de-vente" element={guard('nav.clients.bons-de-vente', <BonVentesPage />)} />
                <Route path="clients/devis/nouveau" element={guard('nav.chantiers.devis', <DevisFormPage />)} />
                <Route path="clients/devis/:id" element={guard('nav.chantiers.devis', <DevisFormPage />)} />
                <Route path="clients/devis" element={guard('nav.chantiers.devis', <DevisListPage />)} />
                <Route path="clients/bons-vente" element={guard('nav.chantiers.bons-vente', <BonExecutionListPage />)} />
                <Route path="clients/reglements-vente" element={guard('nav.clients.reglements-vente', <ReglementClientPage />)} />
                <Route path="clients/reglements" element={guard('nav.clients.reglements-vente', <ReglementClientPage />)} />
                <Route path="clients/factures-ventes" element={guard('nav.facturation.factures-ventes', <ModulePage />)} />
                <Route path="clients/reglements-factures" element={guard('nav.facturation.reglements', <ReglementFactureVentePage />)} />
                <Route path="clients/balance" element={guard('nav.clients.balance', <ClientBalancePage />)} />
                <Route path="clients/releve-compte" element={guard('nav.clients.releve-compte', <ClientRelevePage />)} />
                <Route path="clients/relance" element={guard('nav.clients.relance', <ClientRelancePage />)} />
                <Route path="clients/prospection" element={guard('nav.clients.prospection', <ProspectionPage />)} />
                <Route path="interaction/frequentation" element={guard('nav.interaction.frequentation', <InteractionFrequentationPage />)} />

                {/* Facturation */}
                <Route path="facturation/depot-a" element={guard('nav.facturation.depot-a', <FactureAchatsPage depotFilter="depot_a" pageTitle="Ste A. BOUYAHYA" />)} />
                <Route path="facturation/depot-b" element={guard('nav.facturation.depot-b', <FactureAchatsPage depotFilter="depot_b" pageTitle="Ste Fatari et Associes" />)} />
                <Route path="facturation/depot-c" element={guard('nav.facturation.depot-c', <FactureAchatsPage depotFilter="depot_c" pageTitle="Ste Aabach Lilbinae" />)} />
                <Route path="facturation/reglement" element={guard('nav.fournisseurs.reglements-achats', <ReglementFournisseurPage />)} />
                <Route path="facturation/factures-ventes" element={guard('nav.facturation.factures-ventes', <FactureVentesPage />)} />
                <Route path="facturation/reglements" element={guard('nav.facturation.reglements', <ReglementFactureVentePage />)} />
                <Route path="facturation/balance" element={guard('nav.facturation.balance', <ModulePage />)} />
                <Route path="fournisseurs/reglements-achats" element={guard('nav.fournisseurs.reglements-achats', <ReglementFournisseurPage />)} />

                {/* Stock */}
                <Route path="stock/produits" element={guard('nav.stock.produits', <FicheProduitPage />)} />
                <Route path="stock/mouvements" element={guard('nav.stock.mouvements', <StockMouvementsPage />)} />
                <Route path="stock/fiscal" element={guard('nav.stock.fiscal', <ModulePage />)} />

                {/* Chantiers */}
                <Route path="chantiers/carte" element={guard('nav.chantiers.carte', <ChantiersPage />)} />
                <Route path="chantiers/bons-commande" element={guard('nav.chantiers.bons-commande', <ModulePage />)} />
                <Route path="chantiers/suivi-depenses" element={guard('nav.chantiers.suivi-depenses', <ModulePage />)} />

                {/* Personnel */}
                <Route path="personnel/fiches" element={guard('nav.personnel.fiches', <GenericListPage title="Fiche Personnel" subtitle="Gestion des employés" endpoint="/employees" columns={employeeCols} />)} />
                <Route path="personnel/etat-paiement" element={guard('nav.personnel.etat-paiement', <ModulePage />)} />

                {/* Suivi Monétaire */}
                <Route path="monetaire/transactions" element={guard('nav.monetaire.transactions', <TransactionsPage />)} />
                <Route path="monetaire/charges" element={guard('nav.monetaire.charges', <ChargesPage />)} />
                <Route path="monetaire/salaires" element={guard('nav.monetaire.salaires', <ModulePage />)} />
                <Route path="monetaire/tresorerie" element={guard('nav.monetaire.tresorerie', <ModulePage />)} />
                <Route path="monetaire/rentabilite" element={guard('nav.monetaire.rentabilite', <ProfitabilityPage />)} />

                {/* Configuration */}
                <Route path="configuration/utilisateurs" element={guard('nav.configuration.utilisateurs', <UsersPage />)} />
                <Route path="configuration/partenaires" element={guard('nav.configuration.partenaires', <PartnersPage />)} />
                <Route path="configuration/autorisations" element={guard('nav.configuration.autorisations', <UserAuthorizationsPage />)} />
                <Route path="configuration/chauffeurs" element={guard('nav.configuration.chauffeurs', <ChauffeursPage />)} />
                <Route path="configuration/app" element={guard('nav.configuration.app', <AppInstallPage />)} />

                {/* Redirections anciennes routes */}
                <Route path="chantiers" element={<Navigate to="/chantiers/carte" replace />} />
                <Route path="achats" element={<Navigate to="/fournisseurs/bons-achats" replace />} />
                <Route path="stock" element={<Navigate to="/stock/produits" replace />} />
                <Route path="fournisseurs" element={<Navigate to="/fournisseurs/fiches" replace />} />
                <Route path="clients" element={<Navigate to="/clients/fiches" replace />} />
                <Route path="personnel" element={<Navigate to="/personnel/fiches" replace />} />
                <Route path="paiements" element={<Navigate to="/monetaire/tresorerie" replace />} />
                <Route path="parametres" element={<Navigate to="/configuration/utilisateurs" replace />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <AppSplash>
                    <BrowserRouter basename="/app">
                        <WorkspaceProvider>
                            <Suspense fallback={<PageFallback />}>
                                <AppRoutes />
                            </Suspense>
                        </WorkspaceProvider>
                    </BrowserRouter>
                </AppSplash>
            </AuthProvider>
        </ThemeProvider>
    );
}
