import { lazy } from 'react';

// Chargement différé des pages : seul le code de la page ouverte est téléchargé.
export const Dashboard = lazy(() => import('../pages/Dashboard'));
export const ChantiersPage = lazy(() => import('../pages/ChantiersPage'));
export const BonAchatsPage = lazy(() => import('../pages/BonAchatsPage'));
export const BonVentesPage = lazy(() => import('../pages/BonVentesPage'));
export const ReglementFournisseurPage = lazy(() => import('../pages/ReglementFournisseurPage'));
export const ReglementClientPage = lazy(() => import('../pages/ReglementClientPage'));
export const ReglementFactureVentePage = lazy(() => import('../pages/ReglementFactureVentePage'));
export const FicheProduitPage = lazy(() => import('../pages/FicheProduitPage'));
export const StockMouvementsPage = lazy(() => import('../pages/StockMouvementsPage'));
export const GenericListPage = lazy(() => import('../pages/GenericListPage'));
export const ModulePage = lazy(() => import('../pages/ModulePage'));
export const FicheFournisseurPage = lazy(() => import('../pages/FicheFournisseurPage'));
export const FicheClientPage = lazy(() => import('../pages/FicheClientPage'));
export const BonExecutionListPage = lazy(() => import('../pages/clients/BonExecutionListPage'));
export const ClientBalancePage = lazy(() => import('../pages/clients/ClientBalancePage'));
export const DevisListPage = lazy(() => import('../pages/devis/DevisListPage'));
export const DevisFormPage = lazy(() => import('../pages/devis/DevisFormPage'));
export const TransactionsPage = lazy(() => import('../pages/TransactionsPage'));
export const ChargesPage = lazy(() => import('../pages/ChargesPage'));
export const FactureAchatsPage = lazy(() => import('../pages/FactureAchatsPage'));
export const FactureVentesPage = lazy(() => import('../pages/FactureVentesPage'));
export const SupplierBalancePage = lazy(() => import('../pages/SupplierBalancePage'));
export const SupplierRelevePage = lazy(() => import('../pages/SupplierRelevePage'));
export const SupplierReliquatPage = lazy(() => import('../pages/SupplierReliquatPage'));
export const ClientRelevePage = lazy(() => import('../pages/ClientRelevePage'));
export const ClientRelancePage = lazy(() => import('../pages/ClientRelancePage'));
export const UsersPage = lazy(() => import('../pages/UsersPage'));
export const PartnersPage = lazy(() => import('../pages/PartnersPage'));
export const UserAuthorizationsPage = lazy(() => import('../pages/UserAuthorizationsPage'));
export const ChauffeursPage = lazy(() => import('../pages/ChauffeursPage'));
export const PortalOrdersPage = lazy(() => import('../pages/portal/PortalOrdersPage'));
export const PortalPaymentsPage = lazy(() => import('../pages/portal/PortalPaymentsPage'));
export const PortalBalancePage = lazy(() => import('../pages/portal/PortalBalancePage'));
export const PortalRelevePage = lazy(() => import('../pages/portal/PortalRelevePage'));

export function PageFallback() {
    return (
        <div className="flex flex-1 items-center justify-center p-10">
            <div className="w-7 h-7 border-4 border-brand-navy border-t-transparent rounded-full animate-spin" />
        </div>
    );
}
