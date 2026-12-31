import { lazy } from 'react';

const loaders = {
    Dashboard: () => import('../pages/Dashboard'),
    ChantiersPage: () => import('../pages/ChantiersPage'),
    BonAchatsPage: () => import('../pages/BonAchatsPage'),
    BonVentesPage: () => import('../pages/BonVentesPage'),
    ReglementFournisseurPage: () => import('../pages/ReglementFournisseurPage'),
    ReglementClientPage: () => import('../pages/ReglementClientPage'),
    ReglementFactureVentePage: () => import('../pages/ReglementFactureVentePage'),
    FicheProduitPage: () => import('../pages/FicheProduitPage'),
    StockMouvementsPage: () => import('../pages/StockMouvementsPage'),
    GenericListPage: () => import('../pages/GenericListPage'),
    ModulePage: () => import('../pages/ModulePage'),
    FicheFournisseurPage: () => import('../pages/FicheFournisseurPage'),
    FicheClientPage: () => import('../pages/FicheClientPage'),
    BonExecutionListPage: () => import('../pages/clients/BonExecutionListPage'),
    ClientBalancePage: () => import('../pages/clients/ClientBalancePage'),
    DevisListPage: () => import('../pages/devis/DevisListPage'),
    DevisFormPage: () => import('../pages/devis/DevisFormPage'),
    TransactionsPage: () => import('../pages/TransactionsPage'),
    ChargesPage: () => import('../pages/ChargesPage'),
    FactureAchatsPage: () => import('../pages/FactureAchatsPage'),
    FactureVentesPage: () => import('../pages/FactureVentesPage'),
    SupplierBalancePage: () => import('../pages/SupplierBalancePage'),
    SupplierRelevePage: () => import('../pages/SupplierRelevePage'),
    SupplierReliquatPage: () => import('../pages/SupplierReliquatPage'),
    SupplierAnalysisPage: () => import('../pages/SupplierAnalysisPage'),
    ProfitabilityPage: () => import('../pages/ProfitabilityPage'),
    ClientRelevePage: () => import('../pages/ClientRelevePage'),
    ClientRelancePage: () => import('../pages/ClientRelancePage'),
    ProspectionPage: () => import('../pages/ProspectionPage'),
    InteractionFrequentationPage: () => import('../pages/InteractionFrequentationPage'),
    UsersPage: () => import('../pages/UsersPage'),
    PartnersPage: () => import('../pages/PartnersPage'),
    UserAuthorizationsPage: () => import('../pages/UserAuthorizationsPage'),
    ChauffeursPage: () => import('../pages/ChauffeursPage'),
    AppInstallPage: () => import('../pages/AppInstallPage'),
    PortalOrdersPage: () => import('../pages/portal/PortalOrdersPage'),
    PortalPaymentsPage: () => import('../pages/portal/PortalPaymentsPage'),
    PortalBalancePage: () => import('../pages/portal/PortalBalancePage'),
    PortalRelevePage: () => import('../pages/portal/PortalRelevePage'),
    PartnerGestionPage: () => import('../pages/portal/PartnerGestionPage'),
    TachesPage: () => import('../pages/TachesPage'),
};

const ROUTE_LOADERS = {
    '/': loaders.Dashboard,
    '/fournisseurs/fiches': loaders.FicheFournisseurPage,
    '/fournisseurs/bons-achats': loaders.BonAchatsPage,
    '/fournisseurs/balance': loaders.SupplierBalancePage,
    '/fournisseurs/releve-compte': loaders.SupplierRelevePage,
    '/fournisseurs/etat-reliquat': loaders.SupplierReliquatPage,
    '/fournisseurs/analyse-financiere': loaders.SupplierAnalysisPage,
    '/monetaire/rentabilite': loaders.ProfitabilityPage,
    '/fournisseurs/reglements-achats': loaders.ReglementFournisseurPage,
    '/clients/fiches': loaders.FicheClientPage,
    '/clients/bons-de-vente': loaders.BonVentesPage,
    '/clients/devis': loaders.DevisListPage,
    '/clients/devis/nouveau': loaders.DevisFormPage,
    '/clients/bons-vente': loaders.BonExecutionListPage,
    '/clients/reglements-vente': loaders.ReglementClientPage,
    '/clients/reglements': loaders.ReglementClientPage,
    '/clients/factures-ventes': loaders.ModulePage,
    '/clients/reglements-factures': loaders.ReglementFactureVentePage,
    '/clients/balance': loaders.ClientBalancePage,
    '/clients/releve-compte': loaders.ClientRelevePage,
    '/clients/relance': loaders.ClientRelancePage,
    '/clients/prospection': loaders.ProspectionPage,
    '/interaction/frequentation': loaders.InteractionFrequentationPage,
    '/facturation/depot-a': loaders.FactureAchatsPage,
    '/facturation/depot-b': loaders.FactureAchatsPage,
    '/facturation/depot-c': loaders.FactureAchatsPage,
    '/facturation/reglement': loaders.ReglementFournisseurPage,
    '/facturation/factures-ventes': loaders.FactureVentesPage,
    '/facturation/reglements': loaders.ReglementFactureVentePage,
    '/facturation/balance': loaders.ModulePage,
    '/stock/produits': loaders.FicheProduitPage,
    '/stock/mouvements': loaders.StockMouvementsPage,
    '/stock/fiscal': loaders.ModulePage,
    '/chantiers/carte': loaders.ChantiersPage,
    '/chantiers/bons-commande': loaders.ModulePage,
    '/chantiers/suivi-depenses': loaders.ModulePage,
    '/personnel/fiches': loaders.GenericListPage,
    '/personnel/etat-paiement': loaders.ModulePage,
    '/monetaire/transactions': loaders.TransactionsPage,
    '/monetaire/charges': loaders.ChargesPage,
    '/monetaire/salaires': loaders.ModulePage,
    '/monetaire/tresorerie': loaders.ModulePage,
    '/configuration/utilisateurs': loaders.UsersPage,
    '/configuration/partenaires': loaders.PartnersPage,
    '/configuration/autorisations': loaders.UserAuthorizationsPage,
    '/configuration/chauffeurs': loaders.ChauffeursPage,
    '/configuration/app': loaders.AppInstallPage,
    '/portal': loaders.PortalOrdersPage,
    '/portal/reglements': loaders.PortalPaymentsPage,
    '/portal/balance': loaders.PortalBalancePage,
    '/portal/releve': loaders.PortalRelevePage,
};

const prefetched = new Set();

export function prefetchRoute(path) {
    if (!path) return;
    const clean = path.split('?')[0];
    const loader = ROUTE_LOADERS[clean]
        || (/^\/portal\/(achats|ventes|stock)/.test(clean) ? loaders.PartnerGestionPage : null);
    if (!loader || prefetched.has(loader)) return;
    prefetched.add(loader);
    loader().catch(() => {
        prefetched.delete(loader);
    });
}

// Chargement différé des pages : seul le code de la page ouverte est téléchargé.
export const Dashboard = lazy(loaders.Dashboard);
export const ChantiersPage = lazy(loaders.ChantiersPage);
export const BonAchatsPage = lazy(loaders.BonAchatsPage);
export const BonVentesPage = lazy(loaders.BonVentesPage);
export const ReglementFournisseurPage = lazy(loaders.ReglementFournisseurPage);
export const ReglementClientPage = lazy(loaders.ReglementClientPage);
export const ReglementFactureVentePage = lazy(loaders.ReglementFactureVentePage);
export const FicheProduitPage = lazy(loaders.FicheProduitPage);
export const StockMouvementsPage = lazy(loaders.StockMouvementsPage);
export const GenericListPage = lazy(loaders.GenericListPage);
export const ModulePage = lazy(loaders.ModulePage);
export const FicheFournisseurPage = lazy(loaders.FicheFournisseurPage);
export const FicheClientPage = lazy(loaders.FicheClientPage);
export const BonExecutionListPage = lazy(loaders.BonExecutionListPage);
export const ClientBalancePage = lazy(loaders.ClientBalancePage);
export const DevisListPage = lazy(loaders.DevisListPage);
export const DevisFormPage = lazy(loaders.DevisFormPage);
export const TransactionsPage = lazy(loaders.TransactionsPage);
export const ChargesPage = lazy(loaders.ChargesPage);
export const FactureAchatsPage = lazy(loaders.FactureAchatsPage);
export const FactureVentesPage = lazy(loaders.FactureVentesPage);
export const SupplierBalancePage = lazy(loaders.SupplierBalancePage);
export const SupplierRelevePage = lazy(loaders.SupplierRelevePage);
export const SupplierReliquatPage = lazy(loaders.SupplierReliquatPage);
export const SupplierAnalysisPage = lazy(loaders.SupplierAnalysisPage);
export const ProfitabilityPage = lazy(loaders.ProfitabilityPage);
export const ClientRelevePage = lazy(loaders.ClientRelevePage);
export const ClientRelancePage = lazy(loaders.ClientRelancePage);
export const ProspectionPage = lazy(loaders.ProspectionPage);
export const InteractionFrequentationPage = lazy(loaders.InteractionFrequentationPage);
export const UsersPage = lazy(loaders.UsersPage);
export const PartnersPage = lazy(loaders.PartnersPage);
export const UserAuthorizationsPage = lazy(loaders.UserAuthorizationsPage);
export const ChauffeursPage = lazy(loaders.ChauffeursPage);
export const AppInstallPage = lazy(loaders.AppInstallPage);
export const PortalOrdersPage = lazy(loaders.PortalOrdersPage);
export const PortalPaymentsPage = lazy(loaders.PortalPaymentsPage);
export const PortalBalancePage = lazy(loaders.PortalBalancePage);
export const PortalRelevePage = lazy(loaders.PortalRelevePage);
export const PartnerGestionPage = lazy(loaders.PartnerGestionPage);
export const TachesPage = lazy(loaders.TachesPage);

export function PageFallback() {
    return (
        <div className="flex flex-1 items-center justify-center p-10">
            <div className="w-7 h-7 border-4 border-brand-navy border-t-transparent rounded-full animate-spin" />
        </div>
    );
}
