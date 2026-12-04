import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Activity, Boxes, Cpu } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { statusBadgeVariant } from '@/components/ui/badgeUtils';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { EChart } from '@/components/ui/EChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useDashboardDatasets,
  useDashboardModels,
} from '@/features/dashboard/dashboardApi';
import { formatCompactNumber, formatRelativeTime } from '@/lib/formatters';
import { useUiStore } from '@/stores/uiStore';
import type { MLModelItem } from '@/types/api';

const ALGORITHMS = [
  { name: 'XGBoost', useCase: 'Tabular classification & propensity scoring' },
  { name: 'LightGBM', useCase: 'High-throughput demand forecasting & regression' },
  { name: 'RandomForest', useCase: 'Interpretable anomaly & delay detection' },
];

export function MlWorkbenchPage() {
  const datasetsQuery = useDashboardDatasets({ limit: 50 });
  const modelsQuery = useDashboardModels({ limit: 25 });
  const addToast = useUiStore((s) => s.addToast);

  const datasets = datasetsQuery.data?.items ?? [];
  const models = modelsQuery.data?.items ?? [];
  const [selectedDataset, setSelectedDataset] = useState('');
  const [selectedAlgo, setSelectedAlgo] = useState('XGBoost');

  const handleQueueExperiment = () => {
    const dsName =
      datasets.find((d) => d.id === selectedDataset)?.name ?? datasets[0]?.name ?? 'dataset';
    addToast({
      title: 'Training blueprint prepared',
      description: `${selectedAlgo} configuration staged on ${dsName}. Distributed training launches in Sprint 7.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ML Workbench"
        subtitle="Configure training datasets, select model algorithms, and inspect registered runs."
        actions={
          <Button
            variant="primary"
            size="sm"
            disabled={datasets.length === 0}
            onClick={handleQueueExperiment}
          >
            <Cpu className="h-3.5 w-3.5" />
            Stage Training Blueprint
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Training Experiment Setup</CardTitle>
              <CardDescription>Select an available dataset and algorithm</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ml-dataset-select" className="text-xs font-medium text-ink">
                Training Dataset
              </label>
              <select
                id="ml-dataset-select"
                value={selectedDataset || (datasets[0]?.id ?? '')}
                onChange={(e) => setSelectedDataset(e.target.value)}
                disabled={datasets.length === 0}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-ink focus:border-primary focus:outline-none"
              >
                {datasets.length === 0 ? (
                  <option value="">No datasets registered</option>
                ) : (
                  datasets.map((ds) => (
                    <option key={ds.id} value={ds.id}>
                      {ds.name} ({formatCompactNumber(ds.record_count)} rows)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-ink">Algorithm Family</p>
              {ALGORITHMS.map((algo) => (
                <button
                  key={algo.name}
                  type="button"
                  onClick={() => setSelectedAlgo(algo.name)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selectedAlgo === algo.name
                      ? 'border-primary bg-primary-soft'
                      : 'border-border bg-background/50 hover:border-secondary'
                  }`}
                >
                  <p className="text-xs font-semibold text-ink">{algo.name}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">{algo.useCase}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Registered Models ({models.length})</CardTitle>
              <CardDescription>Live models from the backend registry</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {modelsQuery.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : models.length === 0 ? (
              <EmptyState
                icon={<Cpu className="h-5 w-5" />}
                title="No models trained yet"
                description="Once models are registered or demo records are seeded, experiments will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {models.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-ink">
                        {m.name} <span className="font-mono text-ink-muted">{m.version}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {m.algorithm}
                        {m.accuracy !== null ? ` • Accuracy ${(m.accuracy * 100).toFixed(1)}%` : ''}
                      </p>
                    </div>
                    <Badge variant={statusBadgeVariant(m.status)}>{m.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ModelRegistryPage() {
  const [status, setStatus] = useState('all');
  const { data, isLoading } = useDashboardModels({ status, limit: 50 });

  const columns: ColumnDef<MLModelItem>[] = [
    {
      key: 'name',
      header: 'Model Name',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="font-mono text-xs text-ink-muted">{row.version}</p>
        </div>
      ),
    },
    {
      key: 'algorithm',
      header: 'Algorithm',
      render: (row) => <span className="text-ink-muted">{row.algorithm}</span>,
    },
    {
      key: 'accuracy',
      header: 'Accuracy',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-ink">
          {row.accuracy !== null ? `${(row.accuracy * 100).toFixed(1)}%` : '—'}
        </span>
      ),
    },
    {
      key: 'updated',
      header: 'Updated',
      render: (row) => (
        <span className="text-xs text-ink-muted">{formatRelativeTime(row.updated_at)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Stage',
      align: 'right',
      render: (row) => <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Registry"
        subtitle="Version, govern, and inspect registered ML models across lifecycle stages."
      />

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Model Versions ({data?.total ?? 0})</CardTitle>
            <CardDescription>Live model catalog from ml_models</CardDescription>
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter model stage"
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-ink focus:border-primary focus:outline-none"
          >
            <option value="all">All stages</option>
            <option value="production">Production</option>
            <option value="staging">Staging</option>
            <option value="training">Training</option>
            <option value="archived">Archived</option>
          </select>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={data?.items ?? []}
              getRowKey={(row) => row.id}
              emptyState={
                <div className="p-6">
                  <EmptyState
                    icon={<Boxes className="h-5 w-5" />}
                    title="No models in registry"
                    description="Register trained models or seed demo records to browse versions here."
                  />
                </div>
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function ModelMonitoringPage() {
  const { data, isLoading } = useDashboardModels({ limit: 50 });
  const models = useMemo(() => data?.items ?? [], [data]);

  const accuracyOption: EChartsOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#FFFFFF',
        borderColor: '#EAE6F2',
        textStyle: { color: '#292438', fontSize: 12 },
      },
      grid: { left: 48, right: 20, top: 24, bottom: 36 },
      xAxis: {
        type: 'category',
        data: models.map((m) => `${m.name} (${m.version})`),
        axisLine: { lineStyle: { color: '#EAE6F2' } },
        axisLabel: { color: '#817B91', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        splitLine: { lineStyle: { color: '#F2EFF8' } },
        axisLabel: { color: '#817B91', fontSize: 11, formatter: '{value}%' },
      },
      series: [
        {
          name: 'Validation Accuracy (%)',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { color: '#8B70D6', borderRadius: [4, 4, 0, 0] },
          data: models.map((m) => (m.accuracy !== null ? Number((m.accuracy * 100).toFixed(1)) : 0)),
        },
      ],
    }),
    [models],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Monitoring"
        subtitle="Track validation accuracy and deployment stage health across registered models."
      />

      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : models.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="No models under monitoring"
              description="Registered production and staging models will appear here once created or seeded."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Validation Accuracy Comparison</CardTitle>
                <CardDescription>Accuracy metrics stored on registered ml_models</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <EChart option={accuracyOption} height={260} />
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            {models.map((m) => (
              <Card key={m.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-ink">{m.name}</p>
                    <Badge variant={statusBadgeVariant(m.status)}>{m.status}</Badge>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    {m.algorithm} • {m.version}
                  </p>
                  <p className="mt-3 text-lg font-semibold text-primary">
                    {m.accuracy !== null ? `${(m.accuracy * 100).toFixed(1)}%` : 'N/A'}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
