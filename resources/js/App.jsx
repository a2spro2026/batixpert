import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { firstAllowedPath } from './lib/access';
import ChantiersPage from './pages/ChantiersPage';
import BonAchatsPage from './pages/BonAchatsPage';
import BonVentesPage from './pages/BonVentesPage';
import ReglementFournisseurPage from './pages/ReglementFournisseurPage';
import ReglementClientPage from './pages/ReglementClientPage';
import ReglementFactureVentePage from './pages/ReglementFactureVentePage';
import FicheProduitPage from './pages/FicheProduitPage';
import StockMouvementsPage from './pages/StockMouvementsPage';
import GenericListPage from './pages/GenericListPage';
import ModulePage from './pages/ModulePage';
import FicheFournisseurPage from './pages/FicheFournisseurPage';
import FicheClientPage from './pages/FicheClientPage';
import BonExecutionListPage from './pages/clients/BonExecutionListPage';
import ClientBalancePage from './pages/clients/ClientBalancePage';
import DevisListPage from './pages/devis/DevisListPage';
import DevisFormPage from './pages/devis/DevisFormPage';
import TransactionsPage from './pages/TransactionsPage';
import ChargesPage from './pages/ChargesPage';
import FactureAchatsPage from './pages/FactureAchatsPage';
import FactureVentesPage from './pages/FactureVentesPage';
import SupplierBalancePage from './pages/SupplierBalancePage';
import SupplierRelevePage from './pages/SupplierRelevePage';
import SupplierReliquatPage from './pages/SupplierReliquatPage';
import ClientRelevePage from './pages/ClientRelevePage';
import ClientRelancePage from './pages/ClientRelancePage';
import UsersPage from './pages/UsersPage';
import PartnersPage from './pages/PartnersPage';
import UserAuthorizationsPage from './pages/UserAuthorizationsPage';
import ChauffeursPage from './pages/ChauffeursPage';
import ClientPortalLayout from './components/layout/ClientPortalLayout';
import PortalOrdersPage from './pages/portal/PortalOrdersPage';
import PortalPaymentsPage from './pages/portal/PortalPaymentsPage';
import PortalBalancePage from './pages/portal/PortalBalancePage';
import PortalRelevePage from './pages/portal/PortalRelevePage';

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

function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/portal" element={<ClientPortalRoute><ClientPortalLayout /></ClientPortalRoute>}>
                <Route index element={<PortalScreen perm="portal.orders"><PortalOrdersPage /></PortalScreen>} />
                <Route path="reglements" element={<PortalScreen perm="portal.payments"><PortalPaymentsPage /></PortalScreen>} />
                <Route path="balance" element={<PortalScreen perm="portal.balance"><PortalBalancePage /></PortalScreen>} />
                <Route path="releve" element={<PortalScreen perm="portal.releve"><PortalRelevePage /></PortalScreen>} />
            </Route>
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route index element={<HomeRoute />} />

                {/* Fournisseur */}
                <Route path="fournisseurs/fiches" element={<FicheFournisseurPage />} />
                <Route path="fournisseurs/bons-achats" element={<BonAchatsPage />} />
                <Route path="fournisseurs/balance" element={<SupplierBalancePage />} />
                <Route path="fournisseurs/releve-compte" element={<SupplierRelevePage />} />
                <Route path="fournisseurs/etat-reliquat" element={<SupplierReliquatPage />} />

                {/* Client */}
                <Route path="clients/fiches" element={<FicheClientPage />} />
                <Route path="clients/bons-de-vente" element={<BonVentesPage />} />
                <Route path="clients/devis/nouveau" element={<DevisFormPage />} />
                <Route path="clients/devis/:id" element={<DevisFormPage />} />
                <Route path="clients/devis" element={<DevisListPage />} />
                <Route path="clients/bons-vente" element={<BonExecutionListPage />} />
                <Route path="clients/reglements-vente" element={<ReglementClientPage />} />
                <Route path="clients/reglements" element={<ReglementClientPage />} />
                <Route path="clients/factures-ventes" element={<ModulePage />} />
                <Route path="clients/reglements-factures" element={<ReglementFactureVentePage />} />
                <Route path="clients/balance" element={<ClientBalancePage />} />
                <Route path="clients/releve-compte" element={<ClientRelevePage />} />
                <Route path="clients/relance" element={<ClientRelancePage />} />

                {/* Facturation */}
                <Route path="facturation/depot-a" element={<FactureAchatsPage depotFilter="depot_a" pageTitle="Ste A. BOUYAHYA" />} />
                <Route path="facturation/depot-b" element={<FactureAchatsPage depotFilter="depot_b" pageTitle="Ste Fatari et Associes" />} />
                <Route path="facturation/depot-c" element={<FactureAchatsPage depotFilter="depot_c" pageTitle="Ste Aabach Lilbinae" />} />
                <Route path="facturation/reglement" element={<ReglementFournisseurPage />} />
                <Route path="facturation/factures-ventes" element={<FactureVentesPage />} />
                <Route path="facturation/reglements" element={<ReglementFactureVentePage />} />
                <Route path="facturation/balance" element={<ModulePage />} />
                <Route path="fournisseurs/reglements-achats" element={<ReglementFournisseurPage />} />

                {/* Stock */}
                <Route path="stock/produits" element={<FicheProduitPage />} />
                <Route path="stock/mouvements" element={<StockMouvementsPage />} />
                <Route path="stock/fiscal" element={<ModulePage />} />

                {/* Chantiers */}
                <Route path="chantiers/carte" element={<ChantiersPage />} />
                <Route path="chantiers/bons-commande" element={<ModulePage />} />
                <Route path="chantiers/suivi-depenses" element={<ModulePage />} />

                {/* Personnel */}
                <Route path="personnel/fiches" element={<GenericListPage title="Fiche Personnel" subtitle="Gestion des employés" endpoint="/employees" columns={employeeCols} />} />
                <Route path="personnel/etat-paiement" element={<ModulePage />} />

                {/* Suivi Monétaire */}
                <Route path="monetaire/transactions" element={<TransactionsPage />} />
                <Route path="monetaire/charges" element={<ChargesPage />} />
                <Route path="monetaire/salaires" element={<ModulePage />} />
                <Route path="monetaire/tresorerie" element={<ModulePage />} />

                {/* Configuration */}
                <Route path="configuration/utilisateurs" element={<UsersPage />} />
                <Route path="configuration/partenaires" element={<PartnersPage />} />
                <Route path="configuration/autorisations" element={<UserAuthorizationsPage />} />
                <Route path="configuration/chauffeurs" element={<ChauffeursPage />} />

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
                <BrowserRouter basename="/app">
                    <WorkspaceProvider>
                        <AppRoutes />
                    </WorkspaceProvider>
                </BrowserRouter>
            </AuthProvider>
        </ThemeProvider>
    );
}
