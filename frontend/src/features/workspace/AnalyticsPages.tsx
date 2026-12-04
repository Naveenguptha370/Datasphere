import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { EChartsOption } from 'echarts';
import { ArrowRight, BarChart3, Download, FileSpreadsheet, LayoutGrid } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EChart } from '@/components/ui/EChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useDashboardDatasets,
  useDashboardSummary,
} from '@/features/dashboard/dashboardApi';
import { formatBytes, formatCompactNumber } from '@/lib/formatters';
import { useUiStore } from '@/stores/uiStore';

export function AnalyticsStudioPage() {
  const { data, isLoading } = useDashboardDatasets({ limit: 50 });
  const datasets = useMemo(() => data?.items ?? [], [data]);

  const recordsChartOption: EChartsOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#FFFFFF',
        borderColor: '#EAE6F2',
        textStyle: { color: '#292438', fontSize: 12 },
      },
      grid: { left: 48, right: 20, top: 24, bottom: 48 },
      xAxis: {
        type: 'category',
        data: datasets.map((d) => d.name),
        axisLine: { lineStyle: { color: '#EAE6F2' } },
        axisLabel: { color: '#817B91', fontSize: 10, rotate: 18 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#F2EFF8' } },
        axisLabel: {
          color: '#817B91',
          fontSize: 11,
          formatter: (val: number) => (val >= 1_000_000 ? `${(val / 1_000_000).toFixed(1)}M` : `${val}`),
        },
      },
      series: [
        {
          name: 'Records',
          type: 'bar',
          barMaxWidth: 32,
          itemStyle: { color: '#8B70D6', borderRadius: [4, 4, 0, 0] },
          data: datasets.map((d) => d.record_count),
        },
      ],
    }),
    [datasets],
  );

  const statusBreakdownOption: EChartsOption = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ds of datasets) {
      counts.set(ds.status, (counts.get(ds.status) ?? 0) + 1);
    }
    const colorMap: Record<string, string> = {
      validated: '#269B72',
      active: '#8B70D6',
      processing: '#B9A5F2',
      error: '#D95D76',
    };
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: '#FFFFFF',
        borderColor: '#EAE6F2',
        textStyle: { color: '#292438', fontSize: 12 },
      },
      series: [
        {
          type: 'pie',
          radius: ['48%', '74%'],
          label: { color: '#292438', fontSize: 11 },
          data: Array.from(counts.entries()).map(([name, value]) => ({
            name,
            value,
            itemStyle: { color: colorMap[name] ?? '#817B91' },
          })),
        },
      ],
    };
  }, [datasets]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics Studio"
        subtitle="Explore live dataset volume distributions and catalog health charts."
      />

      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : datasets.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No analytical datasets available"
              description="Register datasets or seed demo data to explore visual distributions in Analytics Studio."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Record Volume by Dataset</CardTitle>
                <CardDescription>Computed directly from cataloged dataset rows</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <EChart option={recordsChartOption} height={280} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Dataset Health Distribution</CardTitle>
                <CardDescription>Breakdown by validation status</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <EChart option={statusBreakdownOption} height={280} />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function DashboardsPage() {
  const navigate = useNavigate();
  const { data } = useDashboardSummary();
  const kpis = data?.kpis;

  const views = [
    {
      title: 'Executive Platform Overview',
      description: 'Unified KPIs, throughput trendlines, pipeline runs, and dataset catalog.',
      metric: `${kpis?.total_datasets ?? 0} Datasets • ${kpis?.active_pipelines ?? 0} Active Pipelines`,
      status: 'Live',
      path: '/',
    },
    {
      title: 'Data Pipeline Reliability',
      description: 'Execution run statuses, record throughput, and run duration telemetry.',
      metric: `${data?.pipeline_activity.length ?? 0} Recent Pipeline Runs`,
      status: 'Live',
      path: '/pipeline-runs',
    },
    {
      title: 'Model Performance & Governance',
      description: 'Registered ML model versions, lifecycle stages, and validation accuracy.',
      metric: `${kpis?.ml_models ?? 0} Registered Models`,
      status: 'Live',
      path: '/model-monitoring',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboards"
        subtitle="Workspace intelligence views powered by live backend endpoints."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {views.map((view) => (
          <Card key={view.title} className="flex flex-col justify-between transition-colors hover:border-secondary">
            <CardHeader>
              <div>
                <CardTitle>{view.title}</CardTitle>
                <CardDescription className="mt-1">{view.description}</CardDescription>
              </div>
              <Badge variant="success">{view.status}</Badge>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <LayoutGrid className="h-3.5 w-3.5 text-primary" />
                {view.metric}
              </span>
              <Button variant="secondary" size="sm" onClick={() => navigate(view.path)}>
                Open
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ReportsPage() {
  const summaryQuery = useDashboardSummary();
  const datasetsQuery = useDashboardDatasets({ limit: 50 });
  const addToast = useUiStore((s) => s.addToast);

  const datasets = datasetsQuery.data?.items ?? [];
  const kpis = summaryQuery.data?.kpis;

  const downloadCsv = () => {
    const header = 'name,source,format,record_count,size_bytes,status,updated_at';
    const rows = datasets.map((d) =>
      [d.name, d.source, d.format, d.record_count, d.size_bytes, d.status, d.updated_at]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'datasphere-dataset-report.csv';
    link.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'CSV report exported', description: `${datasets.length} dataset row(s) downloaded.`, variant: 'success' });
  };

  const downloadJson = () => {
    const payload = {
      generated_at: new Date().toISOString(),
      kpis,
      datasets,
      pipeline_activity: summaryQuery.data?.pipeline_activity ?? [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'datasphere-workspace-summary.json';
    link.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'JSON summary exported', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Generate and export live analytical summaries from workspace data."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={downloadJson} disabled={!kpis}>
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </Button>
            <Button variant="primary" size="sm" onClick={downloadCsv} disabled={datasets.length === 0}>
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Dataset CSV
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Live Workspace Inventory Report</CardTitle>
            <CardDescription>Snapshot of current database state ready for export</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-background/60 p-4">
            <p className="text-xs text-ink-muted">Total Datasets</p>
            <p className="mt-1 text-xl font-semibold text-ink">{kpis?.total_datasets ?? 0}</p>
          </div>
          <div className="rounded-lg border border-border bg-background/60 p-4">
            <p className="text-xs text-ink-muted">Active Pipelines</p>
            <p className="mt-1 text-xl font-semibold text-ink">{kpis?.active_pipelines ?? 0}</p>
          </div>
          <div className="rounded-lg border border-border bg-background/60 p-4">
            <p className="text-xs text-ink-muted">ML Models</p>
            <p className="mt-1 text-xl font-semibold text-ink">{kpis?.ml_models ?? 0}</p>
          </div>
          <div className="rounded-lg border border-border bg-background/60 p-4">
            <p className="text-xs text-ink-muted">Total Storage Tracked</p>
            <p className="mt-1 text-xl font-semibold text-ink">
              {formatBytes(datasets.reduce((sum, d) => sum + d.size_bytes, 0))}
            </p>
          </div>
        </CardContent>
      </Card>

      {datasets.length > 0 ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Included Datasets ({datasets.length})</CardTitle>
              <CardDescription>Rows included in CSV and JSON exports</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-border text-xs">
            {datasets.map((d) => (
              <div key={d.id} className="flex items-center justify-between py-2.5">
                <span className="font-medium text-ink">{d.name}</span>
                <span className="font-mono text-ink-muted">
                  {formatCompactNumber(d.record_count)} records • {d.status}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
