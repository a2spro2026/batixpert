import { Route, Routes } from 'react-router-dom';
import Dashboard from '../pages/Dashboard';
import ChantiersPage from '../pages/ChantiersPage';
import BonAchatsPage from '../pages/BonAchatsPage';
import BonVentesPage from '../pages/BonVentesPage';
import ReglementFournisseurPage from '../pages/ReglementFournisseurPage';
import ReglementClientPage from '../pages/ReglementClientPage';
import ReglementFactureVentePage from '../pages/ReglementFactureVentePage';
import FicheProduitPage from '../pages/FicheProduitPage';
import StockMouvementsPage from '../pages/StockMouvementsPage';
import GenericListPage from '../pages/GenericListPage';
import ModulePage from '../pages/ModulePage';
import FicheFournisseurPage from '../pages/FicheFournisseurPage';
import FicheClientPage from '../pages/FicheClientPage';
import ClientBalancePage from '../pages/clients/ClientBalancePage';
import DevisListPage from '../pages/devis/DevisListPage';
import DevisFormPage from '../pages/devis/DevisFormPage';
import TransactionsPage from '../pages/TransactionsPage';
import ChargesPage from '../pages/ChargesPage';
import FactureAchatsPage from '../pages/FactureAchatsPage';
import FactureVentesPage from '../pages/FactureVentesPage';
import SupplierBalancePage from '../pages/SupplierBalancePage';
import SupplierRelevePage from '../pages/SupplierRelevePage';
import SupplierReliquatPage from '../pages/SupplierReliquatPage';
import ClientRelevePage from '../pages/ClientRelevePage';
import ClientRelancePage from '../pages/ClientRelancePage';
import UsersPage from '../pages/UsersPage';
import PartnersPage from '../pages/PartnersPage';
import UserAuthorizationsPage from '../pages/UserAuthorizationsPage';
import ChauffeursPage from '../pages/ChauffeursPage';

const employeeCols = [
    { key: 'matricule', label: 'Matricule' },
    { key: 'name', label: 'Nom', render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'position', label: 'Poste' },
    { key: 'monthly_salary', label: 'Salaire', render: (r) => `${r.monthly_salary}` },
    { key: 'status', label: 'Statut' },
];

export function SidePageRoutes() {
    return (
        <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/fournisseurs/fiches" element={<FicheFournisseurPage />} />
            <Route path="/fournisseurs/bons-achats" element={<BonAchatsPage />} />
            <Route path="/fournisseurs/balance" element={<SupplierBalancePage />} />
            <Route path="/fournisseurs/releve-compte" element={<SupplierRelevePage />} />
            <Route path="/fournisseurs/etat-reliquat" element={<SupplierReliquatPage />} />
            <Route path="/fournisseurs/reglements-achats" element={<ReglementFournisseurPage />} />
            <Route path="/clients/fiches" element={<FicheClientPage />} />
            <Route path="/clients/bons-de-vente" element={<BonVentesPage />} />
            <Route path="/clients/devis/nouveau" element={<DevisFormPage />} />
            <Route path="/clients/devis/:id" element={<DevisFormPage />} />
            <Route path="/clients/devis" element={<DevisListPage />} />
            <Route path="/clients/reglements-vente" element={<ReglementClientPage />} />
            <Route path="/clients/reglements" element={<ReglementClientPage />} />
            <Route path="/clients/factures-ventes" element={<ModulePage />} />
            <Route path="/clients/reglements-factures" element={<ReglementFactureVentePage />} />
            <Route path="/clients/balance" element={<ClientBalancePage />} />
            <Route path="/clients/releve-compte" element={<ClientRelevePage />} />
            <Route path="/clients/relance" element={<ClientRelancePage />} />
            <Route path="/facturation/depot-a" element={<FactureAchatsPage depotFilter="depot_a" pageTitle="Ste A. BOUYAHYA" />} />
            <Route path="/facturation/depot-b" element={<FactureAchatsPage depotFilter="depot_b" pageTitle="Ste Fatari et Associes" />} />
            <Route path="/facturation/depot-c" element={<FactureAchatsPage depotFilter="depot_c" pageTitle="Ste Aabach Lilbinae" />} />
            <Route path="/facturation/reglement" element={<ReglementFournisseurPage />} />
            <Route path="/facturation/factures-ventes" element={<FactureVentesPage />} />
            <Route path="/facturation/reglements" element={<ReglementFactureVentePage />} />
            <Route path="/facturation/balance" element={<ModulePage />} />
            <Route path="/stock/produits" element={<FicheProduitPage />} />
            <Route path="/stock/mouvements" element={<StockMouvementsPage />} />
            <Route path="/stock/fiscal" element={<ModulePage />} />
            <Route path="/chantiers/carte" element={<ChantiersPage />} />
            <Route path="/chantiers/bons-commande" element={<ModulePage />} />
            <Route path="/chantiers/suivi-depenses" element={<ModulePage />} />
            <Route path="/personnel/fiches" element={<GenericListPage title="Fiche Personnel" subtitle="Gestion des employés" endpoint="/employees" columns={employeeCols} />} />
            <Route path="/personnel/etat-paiement" element={<ModulePage />} />
            <Route path="/monetaire/transactions" element={<TransactionsPage />} />
            <Route path="/monetaire/charges" element={<ChargesPage />} />
            <Route path="/monetaire/salaires" element={<ModulePage />} />
            <Route path="/monetaire/tresorerie" element={<ModulePage />} />
            <Route path="/configuration/utilisateurs" element={<UsersPage />} />
            <Route path="/configuration/partenaires" element={<PartnersPage />} />
            <Route path="/configuration/autorisations" element={<UserAuthorizationsPage />} />
            <Route path="/configuration/chauffeurs" element={<ChauffeursPage />} />
            <Route path="*" element={<div className="p-4 text-sm text-slate-500">Cette page n&apos;est pas disponible en panneau.</div>} />
        </Routes>
    );
}
