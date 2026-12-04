import { useMemo, useState, type FormEvent } from 'react';
import {
  Cable,
  CheckCircle2,
  Database,
  Play,
  Plus,
  ScanSearch,
  Sparkles,
  Trash2,
} from 'lucide-react';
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
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDashboardDatasets } from '@/features/dashboard/dashboardApi';
import {
  useCreateDataSource,
  useDataSources,
  useDatasetDetail,
  useDeleteDataSource,
  useTestDataSource,
} from '@/features/workspace/ingestionApi';
import { ApiError } from '@/lib/apiClient';
import { formatBytes, formatCompactNumber, formatRelativeTime } from '@/lib/formatters';
import { useUiStore } from '@/stores/uiStore';
import type { DataSourceCreatePayload } from '@/types/api';

export function DataSourcesPage() {
  const [connectorFilter, setConnectorFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [connectorType, setConnectorType] =
    useState<DataSourceCreatePayload['connector_type']>('postgresql');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('5432');
  const [databaseName, setDatabaseName] = useState('');
  const [bucketOrTopic, setBucketOrTopic] = useState('');
  const [syncMode, setSyncMode] = useState<DataSourceCreatePayload['sync_mode']>('batch');

  const addToast = useUiStore((s) => s.addToast);
  const sourcesQuery = useDataSources({ connector_type: connectorFilter });
  const createSource = useCreateDataSource();
  const testSource = useTestDataSource();
  const deleteSource = useDeleteDataSource();

  const sources = sourcesQuery.data?.items ?? [];

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast({ title: 'Connector name is required', variant: 'warning' });
      return;
    }

    createSource.mutate(
      {
        name: name.trim(),
        connector_type: connectorType,
        host: host.trim() || undefined,
        port: port.trim() ? Number.parseInt(port, 10) : undefined,
        database_name: databaseName.trim() || undefined,
        bucket_or_topic: bucketOrTopic.trim() || undefined,
        sync_mode: syncMode,
      },
      {
        onSuccess: (created) => {
          addToast({
            title: 'Connector saved',
            description: `${created.name} (${created.connector_type.toUpperCase()}) configured.`,
            variant: 'success',
          });
          setModalOpen(false);
          setName('');
          setHost('');
          setDatabaseName('');
          setBucketOrTopic('');
        },
        onError: (err) => {
          addToast({
            title: 'Failed to save connector',
            description: err instanceof ApiError ? err.message : 'Check connector fields.',
            variant: 'danger',
          });
        },
      },
    );
  };

  const handleTest = (id: string) => {
    testSource.mutate(id, {
      onSuccess: (res) => {
        addToast({
          title: res.status === 'connected' ? 'Connection validated' : 'Configuration incomplete',
          description: res.message,
          variant: res.status === 'connected' ? 'success' : 'warning',
        });
      },
      onError: (err) => {
        addToast({
          title: 'Test failed',
          description: err instanceof ApiError ? err.message : 'Unable to validate connector.',
          variant: 'danger',
        });
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Sources"
        subtitle="Configure enterprise warehouse, object storage, and streaming connectors."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Connector
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Configured Connectors ({sources.length})</CardTitle>
            <CardDescription>Live connector registry persisted in /api/v1/sources</CardDescription>
          </div>
          <select
            value={connectorFilter}
            onChange={(e) => setConnectorFilter(e.target.value)}
            aria-label="Filter connector type"
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-ink focus:border-primary focus:outline-none"
          >
            <option value="all">All types</option>
            <option value="postgresql">PostgreSQL</option>
            <option value="mysql">MySQL</option>
            <option value="snowflake">Snowflake</option>
            <option value="s3">S3</option>
            <option value="kafka">Kafka</option>
            <option value="csv_upload">CSV Upload</option>
          </select>
        </CardHeader>
        <CardContent>
          {sourcesQuery.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-36 w-full" />
              ))}
            </div>
          ) : sources.length === 0 ? (
            <EmptyState
              icon={<Cable className="h-5 w-5" />}
              title="No data sources configured"
              description="Add a PostgreSQL, MySQL, S3, Kafka, or Snowflake connector to manage ingestion origins."
              action={
                <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add First Connector
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="flex flex-col justify-between rounded-lg border border-border bg-background/60 p-4 transition-colors hover:border-secondary"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">{src.name}</p>
                        <p className="mt-0.5 font-mono text-[11px] uppercase text-primary">
                          {src.connector_type} • {src.sync_mode}
                        </p>
                      </div>
                      <Badge variant={statusBadgeVariant(src.status)}>{src.status}</Badge>
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-ink-muted">
                      {src.host ? (
                        <p className="truncate font-mono text-[11px]">
                          Host: {src.host}
                          {src.port ? `:${src.port}` : ''}
                        </p>
                      ) : null}
                      {src.database_name ? (
                        <p className="truncate font-mono text-[11px]">DB: {src.database_name}</p>
                      ) : null}
                      {src.bucket_or_topic ? (
                        <p className="truncate font-mono text-[11px]">
                          Target: {src.bucket_or_topic}
                        </p>
                      ) : null}
                      <p className="text-[11px]">
                        {src.last_tested_at
                          ? `Tested ${formatRelativeTime(src.last_tested_at)}`
                          : 'Not tested yet'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      isLoading={testSource.isPending}
                      onClick={() => handleTest(src.id)}
                    >
                      <Play className="h-3 w-3" />
                      Test Connection
                    </Button>
                    <button
                      type="button"
                      aria-label={`Delete ${src.name}`}
                      onClick={() =>
                        deleteSource.mutate(src.id, {
                          onSuccess: () =>
                            addToast({ title: `Removed ${src.name}`, variant: 'default' }),
                        })
                      }
                      className="rounded-md p-1.5 text-ink-muted hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Configure New Data Source"
        description="Store connector endpoint metadata safely (no plaintext credentials)."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Connector Name"
            placeholder="e.g. Sales Analytics Warehouse"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="connector-type" className="block text-xs font-medium text-ink">
                Connector Type
              </label>
              <select
                id="connector-type"
                value={connectorType}
                onChange={(e) =>
                  setConnectorType(e.target.value as DataSourceCreatePayload['connector_type'])
                }
                className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-ink"
              >
                <option value="postgresql">PostgreSQL</option>
                <option value="mysql">MySQL</option>
                <option value="snowflake">Snowflake</option>
                <option value="s3">Amazon S3</option>
                <option value="kafka">Kafka</option>
                <option value="csv_upload">CSV Upload</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sync-mode" className="block text-xs font-medium text-ink">
                Sync Mode
              </label>
              <select
                id="sync-mode"
                value={syncMode}
                onChange={(e) =>
                  setSyncMode(e.target.value as DataSourceCreatePayload['sync_mode'])
                }
                className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-ink"
              >
                <option value="batch">Batch</option>
                <option value="incremental">Incremental</option>
                <option value="streaming">Streaming</option>
              </select>
            </div>
          </div>

          {['postgresql', 'mysql', 'snowflake'].includes(connectorType) ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Input
                    label="Host"
                    placeholder="db.internal"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                  />
                </div>
                <Input
                  label="Port"
                  type="number"
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                />
              </div>
              <Input
                label="Database Name"
                placeholder="analytics_prod"
                value={databaseName}
                onChange={(e) => setDatabaseName(e.target.value)}
              />
            </>
          ) : null}

          {['s3', 'kafka'].includes(connectorType) ? (
            <Input
              label={connectorType === 's3' ? 'S3 Bucket URI' : 'Kafka Topic'}
              placeholder={
                connectorType === 's3' ? 's3://datasphere-lake/raw' : 'events.transactions'
              }
              value={bucketOrTopic}
              onChange={(e) => setBucketOrTopic(e.target.value)}
            />
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={createSource.isPending}>
              Save Connector
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function DataProfilingPage() {
  const { data, isLoading } = useDashboardDatasets({ limit: 50 });
  const datasets = useMemo(() => data?.items ?? [], [data]);
  const [selectedId, setSelectedId] = useState<string>('');

  const selected = useMemo(
    () => datasets.find((d) => d.id === selectedId) ?? datasets[0] ?? null,
    [datasets, selectedId],
  );
  const detailQuery = useDatasetDetail(selected?.id ?? null);
  const inferredColumns = detailQuery.data?.columns ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Profiling"
        subtitle="Inspect dataset structure, inferred column types, and storage metrics."
      />

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : datasets.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<ScanSearch className="h-5 w-5" />}
              title="No datasets available to profile"
              description="Upload or register datasets to inspect inferred columns and profile metrics."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Select Dataset</CardTitle>
                <CardDescription>Choose a cataloged dataset to inspect</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {datasets.map((ds) => {
                const isSelected = selected?.id === ds.id;
                return (
                  <button
                    key={ds.id}
                    type="button"
                    onClick={() => setSelectedId(ds.id)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary-soft'
                        : 'border-border bg-background/50 hover:border-secondary'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-ink">{ds.name}</span>
                      <Badge variant={statusBadgeVariant(ds.status)}>{ds.status}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {ds.source} • {formatCompactNumber(ds.record_count)} rows
                    </p>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {selected ? (
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>{selected.name}</CardTitle>
                    <CardDescription>
                      Source: {selected.source} • Format: {selected.format.toUpperCase()}
                    </CardDescription>
                  </div>
                  <Badge variant={statusBadgeVariant(selected.status)}>{selected.status}</Badge>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-background/60 p-3.5">
                    <p className="text-xs text-ink-muted">Total Records</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-ink">
                      {formatCompactNumber(selected.record_count)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-3.5">
                    <p className="text-xs text-ink-muted">Storage Footprint</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-ink">
                      {formatBytes(selected.size_bytes)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-3.5">
                    <p className="text-xs text-ink-muted">Last Refreshed</p>
                    <p className="mt-1 text-sm font-semibold text-ink">
                      {formatRelativeTime(selected.updated_at)}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Schema Profile ({inferredColumns.length} columns)</CardTitle>
                    <CardDescription>
                      Column types inferred automatically from uploaded files
                    </CardDescription>
                  </div>
                  <Database className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  {inferredColumns.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      No column schema inferred for this metadata entry yet. Upload a CSV/JSON/JSONL
                      file under Datasets to inspect column types and nullability.
                    </p>
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {inferredColumns.map((col) => (
                        <div
                          key={col.name}
                          className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2 text-xs"
                        >
                          <span className="font-mono font-semibold text-ink">{col.name}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="primary">{col.dtype}</Badge>
                            <span className="text-[11px] text-ink-muted">
                              {col.nullable ? 'nullable' : 'non-null'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

const CLEANING_RULES = [
  {
    id: 'trim_whitespace',
    label: 'Trim leading & trailing whitespace',
    description: 'Normalize string columns across text fields.',
  },
  {
    id: 'dedupe_keys',
    label: 'Deduplicate composite primary keys',
    description: 'Retain latest timestamped row when duplicate keys appear.',
  },
  {
    id: 'utf8_sanitize',
    label: 'Sanitize malformed UTF-8 sequences',
    description: 'Strip or quarantine invalid byte encodings on ingestion.',
  },
  {
    id: 'utc_timestamps',
    label: 'Standardize timestamps to UTC ISO-8601',
    description: 'Convert mixed timezone formats into canonical UTC.',
  },
  {
    id: 'null_policy',
    label: 'Flag or impute critical null fields',
    description: 'Enforce non-null constraints on required business columns.',
  },
];

export function DataCleaningPage() {
  const { data } = useDashboardDatasets({ limit: 50 });
  const datasets = data?.items ?? [];
  const addToast = useUiStore((s) => s.addToast);

  const [selectedDataset, setSelectedDataset] = useState('');
  const [enabledRules, setEnabledRules] = useState<string[]>([
    'trim_whitespace',
    'dedupe_keys',
    'utc_timestamps',
  ]);

  const activeDatasetName =
    datasets.find((d) => d.id === selectedDataset)?.name ?? datasets[0]?.name ?? 'No dataset selected';

  const toggleRule = (id: string) => {
    setEnabledRules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSaveRecipe = () => {
    addToast({
      title: 'Cleaning recipe staged',
      description: `${enabledRules.length} rule(s) configured for ${activeDatasetName}. Execution engine activates in Sprint 3.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Cleaning"
        subtitle="Compose reproducible validation and standardization rules for raw datasets."
        actions={
          <Button
            variant="primary"
            size="sm"
            disabled={datasets.length === 0 || enabledRules.length === 0}
            onClick={handleSaveRecipe}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Stage Cleaning Recipe ({enabledRules.length})
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Transformation Rule Checklist</CardTitle>
              <CardDescription>Select rules to include in the dataset cleaning recipe</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {CLEANING_RULES.map((rule) => {
              const checked = enabledRules.includes(rule.id);
              return (
                <label
                  key={rule.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                    checked
                      ? 'border-primary bg-primary-soft'
                      : 'border-border bg-background/50 hover:border-secondary'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRule(rule.id)}
                    className="mt-0.5 h-4 w-4 accent-[#8B70D6]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-ink">{rule.label}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{rule.description}</p>
                  </div>
                </label>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Target Dataset & Summary</CardTitle>
              <CardDescription>Live dataset targets from catalog</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="cleaning-dataset-select" className="text-xs font-medium text-ink">
                Target Dataset
              </label>
              <select
                id="cleaning-dataset-select"
                value={selectedDataset || (datasets[0]?.id ?? '')}
                onChange={(e) => setSelectedDataset(e.target.value)}
                disabled={datasets.length === 0}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-ink focus:border-primary focus:bg-surface focus:outline-none"
              >
                {datasets.length === 0 ? (
                  <option value="">No datasets registered</option>
                ) : (
                  datasets.map((ds) => (
                    <option key={ds.id} value={ds.id}>
                      {ds.name} ({ds.status})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="rounded-lg border border-border bg-background/60 p-3.5 text-xs">
              <p className="font-semibold text-ink">Active Rule Pipeline</p>
              <ul className="mt-2 space-y-1.5 text-ink-muted">
                {enabledRules.length === 0 ? (
                  <li>Select at least one rule to stage.</li>
                ) : (
                  enabledRules.map((id) => {
                    const rule = CLEANING_RULES.find((r) => r.id === id);
                    return (
                      <li key={id} className="flex items-center gap-1.5 text-ink">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                        <span>{rule?.label}</span>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
