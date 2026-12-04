import { ClipboardList, ShoppingBag } from 'lucide-react';
import ReportTable from './ReportTable';

function formatMontant(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatQte(value) {
    return (Number(value) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

function SoldeCell({ value }) {
    const n = Number(value) || 0;
    const color = n > 0
        ? 'text-red-600 dark:text-red-400'
        : n < 0
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-slate-500';
    return <span className={`font-semibold tabular-nums ${color}`}>{formatMontant(n)}</span>;
}

const bonsAchatsColumns = [
    { key: 'date', label: 'Date' },
    { key: 'fournisseur', label: 'Fournisseurs' },
    { key: 'bn_numero', label: 'BN N°', render: (v) => <span className="font-mono text-xs font-semibold text-brand-navy dark:text-orange-400">{v || '—'}</span> },
    { key: 'qte', label: 'Qte', align: 'right', render: (v) => formatQte(v) },
    { key: 'montant_bon', label: 'Montant Bon', align: 'right', render: (v) => <span className="font-semibold tabular-nums text-brand-navy dark:text-orange-400">{formatMontant(v)}</span> },
    { key: 'solde', label: 'Solde', align: 'right', render: (v) => <SoldeCell value={v} /> },
];

const bonsVentesColumns = [
    { key: 'date', label: 'Date' },
    { key: 'client', label: 'Client' },
    { key: 'bn_numero', label: 'BN N°', render: (v) => <span className="font-mono text-xs font-semibold text-brand-navy dark:text-blue-400">{v || '—'}</span> },
    { key: 'qte', label: 'Qte', align: 'right', render: (v) => formatQte(v) },
    { key: 'montant_bon', label: 'Montant Bon', align: 'right', render: (v) => <span className="font-semibold tabular-nums text-brand-navy dark:text-blue-400">{formatMontant(v)}</span> },
    { key: 'solde', label: 'Solde', align: 'right', render: (v) => <SoldeCell value={v} /> },
];

export default function DashboardTables({ tables, loading }) {
    return (
        <div className="space-y-6 pb-2">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ReportTable
                    title="5 Derniers Bons Achats"
                    icon={ClipboardList}
                    columns={bonsAchatsColumns}
                    rows={tables?.derniers_bons_achats}
                    loading={loading}
                    accent="from-amber-500 via-orange-500 to-orange-700"
                    headerStyle="gray"
                    showCount={false}
                />
                <ReportTable
                    title="5 Derniers Bons Ventes"
                    icon={ShoppingBag}
                    columns={bonsVentesColumns}
                    rows={tables?.derniers_bons_ventes}
                    loading={loading}
                    accent="from-blue-600 via-blue-700 to-slate-800"
                    headerStyle="gray"
                    showCount={false}
                />
            </div>
        </div>
    );
}
