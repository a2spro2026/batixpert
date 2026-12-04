import AnnualDashboard from './AnnualDashboard';
import DashboardTables from './DashboardTables';
import { useDashboard } from '../../hooks/useDashboard';

export default function DashboardSection() {
    const { data, loading } = useDashboard();

    return (
        <div className="flex flex-col flex-1 min-h-0 h-full overflow-hidden">
            <div className="flex-1 min-h-0 overflow-auto overscroll-contain touch-pan-y px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
                <AnnualDashboard>
                    <DashboardTables tables={data?.tables} loading={loading} />
                </AnnualDashboard>
            </div>
        </div>
    );
}
