import { Cpu, Database, GitBranch, HardDrive } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCompactNumber } from '@/lib/formatters';
import type { DashboardKpis } from '@/types/api';

interface KpiCardsProps {
  kpis?: DashboardKpis;
  isLoading: boolean;
}

export function KpiCards({ kpis, isLoading }: KpiCardsProps) {
  const items = [
    {
      label: 'Total Datasets',
      value: kpis ? formatCompactNumber(kpis.total_datasets) : '0',
      helper: kpis?.total_datasets ? 'Cataloged in DataSphere DB' : 'No datasets registered yet',
      icon: Database,
    },
    {
      label: 'Active Pipelines',
      value: kpis ? formatCompactNumber(kpis.active_pipelines) : '0',
      helper: kpis?.active_pipelines ? 'Scheduled & active flows' : 'No active pipelines',
      icon: GitBranch,
    },
    {
      label: 'ML Models',
      value: kpis ? formatCompactNumber(kpis.ml_models) : '0',
      helper: kpis?.ml_models ? 'Registered in Model Registry' : 'No models registered',
      icon: Cpu,
    },
    {
      label: 'Data Processed',
      value: kpis ? `${kpis.data_processed_gb.toFixed(2)} GB` : '0.00 GB',
      helper: kpis
        ? `${formatCompactNumber(kpis.total_records_processed)} total records`
        : 'Awaiting pipeline runs',
      icon: HardDrive,
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="transition-colors hover:border-secondary">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink-muted">{item.label}</p>
                  {isLoading ? (
                    <Skeleton className="mt-2 h-7 w-20" />
                  ) : (
                    <p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
                      {item.value}
                    </p>
                  )}
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-soft text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              {isLoading ? (
                <Skeleton className="mt-3 h-3.5 w-36" />
              ) : (
                <p className="mt-3 text-xs text-ink-muted">{item.helper}</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
