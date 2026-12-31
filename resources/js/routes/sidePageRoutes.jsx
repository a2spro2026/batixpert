import { Route, Routes } from 'react-router-dom';
import { Suspense } from 'react';
import { BonAchatsPage, BonVentesPage, ChantiersPage, ChargesPage, ChauffeursPage, AppInstallPage, ClientBalancePage, ClientRelancePage, ProspectionPage, InteractionFrequentationPage, ClientRelevePage, Dashboard, DevisFormPage, DevisListPage, FactureAchatsPage, FactureVentesPage, FicheClientPage, FicheFournisseurPage, FicheProduitPage, GenericListPage, ModulePage, PartnersPage, ReglementClientPage, ReglementFactureVentePage, ReglementFournisseurPage, SupplierAnalysisPage, ProfitabilityPage, StockMouvementsPage, SupplierBalancePage, SupplierRelevePage, SupplierReliquatPage, TransactionsPage, UserAuthorizationsPage, UsersPage, PageFallback } from './lazyPages';
import { guard } from '../components/RequirePerm';

const employeeCols = [
    { key: 'matricule', label: 'Matricule' },
    { key: 'name', label: 'Nom', render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'position', label: 'Poste' },
    { key: 'monthly_salary', label: 'Salaire', render: (r) => `${r.monthly_salary}` },
    { key: 'status', label: 'Statut' },
];

export function SidePageRoutes() {
    return (
        <Suspense fallback={<PageFallback />}>
        <Routes>
            <Route path="/" element={guard('nav.dashboard', <Dashboard />)} />
            <Route path="/fournisseurs/fiches" element={guard('nav.fournisseurs.fiches', <FicheFournisseurPage />)} />
            <Route path="/fournisseurs/bons-achats" element={guard('nav.fournisseurs.bons-achats', <BonAchatsPage />)} />
            <Route path="/fournisseurs/balance" element={guard('nav.fournisseurs.balance', <SupplierBalancePage />)} />
            <Route path="/fournisseurs/releve-compte" element={guard('nav.fournisseurs.releve-compte', <SupplierRelevePage />)} />
            <Route path="/fournisseurs/etat-reliquat" element={guard('nav.fournisseurs.etat-reliquat', <SupplierReliquatPage />)} />
            <Route path="/fournisseurs/analyse-financiere" element={guard('nav.fournisseurs.analyse-financiere', <SupplierAnalysisPage />)} />
            <Route path="/fournisseurs/reglements-achats" element={guard('nav.fournisseurs.reglements-achats', <ReglementFournisseurPage />)} />
            <Route path="/clients/fiches" element={guard('nav.clients.fiches', <FicheClientPage />)} />
            <Route path="/clients/bons-de-vente" element={guard('nav.clients.bons-de-vente', <BonVentesPage />)} />
            <Route path="/clients/devis/nouveau" element={guard('nav.chantiers.devis', <DevisFormPage />)} />
            <Route path="/clients/devis/:id" element={guard('nav.chantiers.devis', <DevisFormPage />)} />
            <Route path="/clients/devis" element={guard('nav.chantiers.devis', <DevisListPage />)} />
            <Route path="/clients/reglements-vente" element={guard('nav.clients.reglements-vente', <ReglementClientPage />)} />
            <Route path="/clients/reglements" element={guard('nav.clients.reglements-vente', <ReglementClientPage />)} />
            <Route path="/clients/factures-ventes" element={guard('nav.facturation.factures-ventes', <ModulePage />)} />
            <Route path="/clients/reglements-factures" element={guard('nav.facturation.reglements', <ReglementFactureVentePage />)} />
            <Route path="/clients/balance" element={guard('nav.clients.balance', <ClientBalancePage />)} />
            <Route path="/clients/releve-compte" element={guard('nav.clients.releve-compte', <ClientRelevePage />)} />
            <Route path="/clients/relance" element={guard('nav.clients.relance', <ClientRelancePage />)} />
            <Route path="/clients/prospection" element={guard('nav.clients.prospection', <ProspectionPage />)} />
            <Route path="/interaction/frequentation" element={guard('nav.interaction.frequentation', <InteractionFrequentationPage />)} />
            <Route path="/facturation/depot-a" element={guard('nav.facturation.depot-a', <FactureAchatsPage depotFilter="depot_a" pageTitle="Ste A. BOUYAHYA" />)} />
            <Route path="/facturation/depot-b" element={guard('nav.facturation.depot-b', <FactureAchatsPage depotFilter="depot_b" pageTitle="Ste Fatari et Associes" />)} />
            <Route path="/facturation/depot-c" element={guard('nav.facturation.depot-c', <FactureAchatsPage depotFilter="depot_c" pageTitle="Ste Aabach Lilbinae" />)} />
            <Route path="/facturation/reglement" element={guard('nav.fournisseurs.reglements-achats', <ReglementFournisseurPage />)} />
            <Route path="/facturation/factures-ventes" element={guard('nav.facturation.factures-ventes', <FactureVentesPage />)} />
            <Route path="/facturation/reglements" element={guard('nav.facturation.reglements', <ReglementFactureVentePage />)} />
            <Route path="/facturation/balance" element={guard('nav.facturation.balance', <ModulePage />)} />
            <Route path="/stock/produits" element={guard('nav.stock.produits', <FicheProduitPage />)} />
            <Route path="/stock/mouvements" element={guard('nav.stock.mouvements', <StockMouvementsPage />)} />
            <Route path="/stock/fiscal" element={guard('nav.stock.fiscal', <ModulePage />)} />
            <Route path="/chantiers/carte" element={guard('nav.chantiers.carte', <ChantiersPage />)} />
            <Route path="/chantiers/bons-commande" element={guard('nav.chantiers.bons-commande', <ModulePage />)} />
            <Route path="/chantiers/suivi-depenses" element={guard('nav.chantiers.suivi-depenses', <ModulePage />)} />
            <Route path="/personnel/fiches" element={guard('nav.personnel.fiches', <GenericListPage title="Fiche Personnel" subtitle="Gestion des employés" endpoint="/employees" columns={employeeCols} />)} />
            <Route path="/personnel/etat-paiement" element={guard('nav.personnel.etat-paiement', <ModulePage />)} />
            <Route path="/monetaire/transactions" element={guard('nav.monetaire.transactions', <TransactionsPage />)} />
            <Route path="/monetaire/charges" element={guard('nav.monetaire.charges', <ChargesPage />)} />
            <Route path="/monetaire/salaires" element={guard('nav.monetaire.salaires', <ModulePage />)} />
            <Route path="/monetaire/tresorerie" element={guard('nav.monetaire.tresorerie', <ModulePage />)} />
            <Route path="/monetaire/rentabilite" element={guard('nav.monetaire.rentabilite', <ProfitabilityPage />)} />
            <Route path="/configuration/utilisateurs" element={guard('nav.configuration.utilisateurs', <UsersPage />)} />
            <Route path="/configuration/partenaires" element={guard('nav.configuration.partenaires', <PartnersPage />)} />
            <Route path="/configuration/autorisations" element={guard('nav.configuration.autorisations', <UserAuthorizationsPage />)} />
            <Route path="/configuration/chauffeurs" element={guard('nav.configuration.chauffeurs', <ChauffeursPage />)} />
            <Route path="/configuration/app" element={guard('nav.configuration.app', <AppInstallPage />)} />
            <Route path="*" element={<div className="p-4 text-sm text-slate-500">Cette page n&apos;est pas disponible en panneau.</div>} />
        </Routes>
        </Suspense>
    );
}
