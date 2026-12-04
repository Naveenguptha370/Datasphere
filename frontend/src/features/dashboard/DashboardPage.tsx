import { RefreshCw, Database } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/layout/PageHeader';
import { KpiCards } from '@/features/dashboard/KpiCards';
import { DataProcessingChart } from '@/features/dashboard/DataProcessingChart';
import { PipelineActivityCard } from '@/features/dashboard/PipelineActivityCard';
import { RecentDatasetsCard } from '@/features/dashboard/RecentDatasetsCard';
import { QuickActionsCard } from '@/features/dashboard/QuickActionsCard';
import { RecentActivityCard } from '@/features/dashboard/RecentActivityCard';
import {
  useDashboardActivity,
  useDashboardSummary,
} from '@/features/dashboard/dashboardApi';

export function DashboardPage() {
  const navigate = useNavigate();
  const summaryQuery = useDashboardSummary();
  const activityQuery = useDashboardActivity(6);

  const isRefreshing = summaryQuery.isFetching || activityQuery.isFetching;

  const handleRefresh = () => {
    void summaryQuery.refetch();
    void activityQuery.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Good morning, Welcome to DataSphere."
        subtitle="Your unified workspace for data intelligence and analytics."
        badge={
          summaryQuery.data?.kpis.has_demo_data ? (
            <Badge variant="primary">Demo Seed Active</Badge>
          ) : null
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleRefresh} isLoading={isRefreshing}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/datasets')}>
              <Database className="h-3.5 w-3.5" />
              Explore Datasets
            </Button>
          </>
        }
      />

      {summaryQuery.isError ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger"
        >
          Failed to load live dashboard metrics from the backend. Ensure FastAPI and the database are
          running.
        </div>
      ) : null}

      <KpiCards kpis={summaryQuery.data?.kpis} isLoading={summaryQuery.isLoading} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <DataProcessingChart
            data={summaryQuery.data?.processing_history ?? []}
            isLoading={summaryQuery.isLoading}
          />
        </div>
        <div>
          <PipelineActivityCard
            runs={summaryQuery.data?.pipeline_activity ?? []}
            isLoading={summaryQuery.isLoading}
          />
        </div>
      </div>

      <RecentDatasetsCard />

      <div className="grid gap-6 lg:grid-cols-2">
        <QuickActionsCard />
        <RecentActivityCard
          activities={activityQuery.data?.items ?? []}
          isLoading={activityQuery.isLoading}
        />
      </div>
    </div>
  );
}
