import { useEffect, useMemo, useState } from 'react';
import { Background, Controls, ReactFlow, type Edge, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Clock, GitBranch, Play, PlayCircle, RotateCcw, Table2, TerminalSquare } from 'lucide-react';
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
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useDashboardDatasets,
  useDashboardPipelines,
  useDashboardSummary,
  useExecuteSql,
} from '@/features/dashboard/dashboardApi';
import { ApiError } from '@/lib/apiClient';
import { formatCompactNumber, formatDuration, formatRelativeTime } from '@/lib/formatters';
import type { PipelineActivityItem } from '@/types/api';

const PREVIEW_NODES: Node[] = [
  {
    id: 'source',
    position: { x: 30, y: 90 },
    data: { label: 'Source: Raw Dataset Table' },
    style: {
      background: '#FFFFFF',
      border: '1px solid #B9A5F2',
      borderRadius: 8,
      color: '#292438',
      fontSize: 12,
      padding: '10px 14px',
    },
  },
  {
    id: 'clean',
    position: { x: 290, y: 90 },
    data: { label: 'Transform: Deduplicate & Validate' },
    style: {
      background: '#F4F0FA',
      border: '1px solid #8B70D6',
      borderRadius: 8,
      color: '#292438',
      fontSize: 12,
      padding: '10px 14px',
    },
  },
  {
    id: 'sink',
    position: { x: 560, y: 90 },
    data: { label: 'Target: Curated Dataset' },
    style: {
      background: '#FFFFFF',
      border: '1px solid #269B72',
      borderRadius: 8,
      color: '#292438',
      fontSize: 12,
      padding: '10px 14px',
    },
  },
];

const PREVIEW_EDGES: Edge[] = [
  { id: 'e1-2', source: 'source', target: 'clean', style: { stroke: '#8B70D6', strokeWidth: 2 } },
  { id: 'e2-3', source: 'clean', target: 'sink', style: { stroke: '#8B70D6', strokeWidth: 2 } },
];

export function PipelineBuilderPage() {
  const pipelinesQuery = useDashboardPipelines(25);
  const pipelines = pipelinesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pipeline Builder"
        subtitle="Design directed acyclic ETL/ELT workflows visually and inspect registered pipelines."
        badge={<Badge variant="primary">{pipelines.length} Registered</Badge>}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Visual ETL Canvas Foundation</CardTitle>
              <CardDescription>
                Interactive React Flow DAG canvas ready for Sprint 4 node orchestration
              </CardDescription>
            </div>
            <Badge variant="neutral">Canvas Ready</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-[340px] w-full overflow-hidden rounded-lg border border-border bg-background">
              <ReactFlow
                nodes={PREVIEW_NODES}
                edges={PREVIEW_EDGES}
                fitView
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#EAE6F2" gap={18} />
                <Controls showInteractive={false} />
              </ReactFlow>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Registered Pipelines</CardTitle>
              <CardDescription>Live definitions from backend database</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {pipelinesQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-16 w-full" />
                ))}
              </div>
            ) : pipelines.length === 0 ? (
              <EmptyState
                icon={<GitBranch className="h-5 w-5" />}
                title="No pipelines registered"
                description="Pipeline definitions from the backend will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {pipelines.map((p) => (
                  <li key={p.id} className="rounded-lg border border-border bg-background/60 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-ink">{p.name}</p>
                      <Badge variant={statusBadgeVariant(p.status)}>{p.status}</Badge>
                    </div>
                    {p.description ? (
                      <p className="mt-1 text-[11px] text-ink-muted">{p.description}</p>
                    ) : null}
                    <p className="mt-2 font-mono text-[11px] text-primary">Schedule: {p.schedule}</p>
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

export function PipelineRunsPage() {
  const { data, isLoading } = useDashboardSummary();
  const [statusFilter, setStatusFilter] = useState('all');

  const runs = useMemo(() => data?.pipeline_activity ?? [], [data]);
  const filteredRuns = useMemo(() => {
    if (statusFilter === 'all') return runs;
    return runs.filter((r) => r.status.toLowerCase() === statusFilter);
  }, [runs, statusFilter]);

  const succeededCount = runs.filter((r) => r.status === 'succeeded').length;
  const failedCount = runs.filter((r) => r.status === 'failed').length;

  const columns: ColumnDef<PipelineActivityItem>[] = [
    {
      key: 'pipeline_name',
      header: 'Pipeline',
      render: (row) => <span className="font-medium text-ink">{row.pipeline_name}</span>,
    },
    {
      key: 'records_processed',
      header: 'Records Processed',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs">{formatCompactNumber(row.records_processed)}</span>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      align: 'right',
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-muted">
          <Clock className="h-3 w-3" />
          {formatDuration(row.duration_seconds)}
        </span>
      ),
    },
    {
      key: 'started_at',
      header: 'Started',
      render: (row) => (
        <span className="text-xs text-ink-muted">{formatRelativeTime(row.started_at)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pipeline Runs"
        subtitle="Track execution throughput, durations, and statuses across scheduled runs."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Recent Runs Recorded</p>
            <p className="mt-1 text-2xl font-semibold text-ink">{runs.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Succeeded</p>
            <p className="mt-1 text-2xl font-semibold text-success">{succeededCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Failed</p>
            <p className="mt-1 text-2xl font-semibold text-danger">{failedCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Execution History</CardTitle>
            <CardDescription>Live execution records from pipeline_runs</CardDescription>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter pipeline run status"
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-ink focus:border-primary focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="succeeded">Succeeded</option>
            <option value="running">Running</option>
            <option value="failed">Failed</option>
          </select>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={filteredRuns}
              getRowKey={(row) => row.id}
              emptyState={
                <div className="p-6">
                  <EmptyState
                    icon={<PlayCircle className="h-5 w-5" />}
                    title="No pipeline runs found"
                    description="No runs match the active filter or no runs have executed yet."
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

const DEFAULT_SQL_QUERY =
  'SELECT name, source, format, record_count, status\nFROM datasets\nORDER BY record_count DESC\nLIMIT 10;';

const QUERYABLE_TABLES = [
  {
    table: 'datasets',
    columns: 'name, source, format, record_count, size_bytes, status',
    sample: DEFAULT_SQL_QUERY,
  },
  {
    table: 'pipelines',
    columns: 'name, schedule, status, updated_at',
    sample: 'SELECT name, schedule, status, updated_at\nFROM pipelines\nORDER BY name ASC;',
  },
  {
    table: 'pipeline_runs',
    columns: 'status, records_processed, duration_seconds, started_at',
    sample:
      'SELECT status, records_processed, duration_seconds, started_at\nFROM pipeline_runs\nORDER BY started_at DESC\nLIMIT 10;',
  },
  {
    table: 'ml_models',
    columns: 'name, algorithm, version, status, accuracy',
    sample:
      'SELECT name, algorithm, version, status, accuracy\nFROM ml_models\nORDER BY accuracy DESC;',
  },
  {
    table: 'workspace_activities',
    columns: 'action, resource_type, resource_name, actor_name, status',
    sample:
      'SELECT action, resource_type, resource_name, actor_name, status\nFROM workspace_activities\nORDER BY created_at DESC\nLIMIT 10;',
  },
];

export function SqlWorkspacePage() {
  const { data: datasetsData } = useDashboardDatasets({ limit: 50 });
  const datasets = useMemo(() => datasetsData?.items ?? [], [datasetsData]);
  const [sqlText, setSqlText] = useState(DEFAULT_SQL_QUERY);

  const executeSql = useExecuteSql();
  const { mutate: runSqlQuery } = executeSql;

  useEffect(() => {
    runSqlQuery(DEFAULT_SQL_QUERY);
  }, [runSqlQuery]);

  const handleRunQuery = () => {
    if (!sqlText.trim()) return;
    runSqlQuery(sqlText);
  };

  const handleSelectTable = (sampleSql: string) => {
    setSqlText(sampleSql);
    runSqlQuery(sampleSql);
  };

  const handleSelectDatasetFilter = (datasetName: string) => {
    const safeName = datasetName.replace(/'/g, "''");
    const query = `SELECT name, source, format, record_count, size_bytes, status\nFROM datasets\nWHERE name = '${safeName}';`;
    setSqlText(query);
    runSqlQuery(query);
  };

  const sqlErrorMessage =
    executeSql.error instanceof ApiError
      ? executeSql.error.message
      : executeSql.isError
        ? 'Failed to execute SQL query.'
        : null;

  const result = executeSql.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="SQL Workspace"
        subtitle="Write and execute read-only SELECT queries directly against workspace tables."
      />

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Queryable Tables</CardTitle>
                <CardDescription>Click a table to run a sample query</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {QUERYABLE_TABLES.map((item) => (
                <button
                  key={item.table}
                  type="button"
                  onClick={() => handleSelectTable(item.sample)}
                  className="w-full rounded-lg border border-border bg-background/60 p-2.5 text-left transition-colors hover:border-secondary hover:bg-primary-soft"
                >
                  <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-ink">
                    <Table2 className="h-3.5 w-3.5 text-primary" />
                    <span>{item.table}</span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-ink-muted">{item.columns}</p>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Cataloged Datasets</CardTitle>
                <CardDescription>Filter datasets by name</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {datasets.length === 0 ? (
                <p className="text-xs text-ink-muted">No datasets registered yet.</p>
              ) : (
                datasets.map((ds) => (
                  <button
                    key={ds.id}
                    type="button"
                    onClick={() => handleSelectDatasetFilter(ds.name)}
                    className="w-full rounded-lg border border-border bg-background/60 p-2.5 text-left transition-colors hover:border-secondary hover:bg-primary-soft"
                  >
                    <p className="truncate font-mono text-xs font-medium text-ink">{ds.name}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {ds.format.toUpperCase()} • {formatCompactNumber(ds.record_count)} rows
                    </p>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
              <div>
                <CardTitle>Query Editor</CardTitle>
                <CardDescription>
                  Read-only SELECT queries against allowlisted workspace tables (Ctrl+Enter to run)
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectTable(DEFAULT_SQL_QUERY)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={executeSql.isPending}
                  onClick={handleRunQuery}
                >
                  <Play className="h-3.5 w-3.5" />
                  Run Query
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <textarea
                value={sqlText}
                onChange={(e) => setSqlText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleRunQuery();
                  }
                }}
                rows={6}
                spellCheck={false}
                aria-label="SQL query editor"
                className="w-full rounded-lg border border-border bg-background p-3 font-mono text-xs text-ink focus:border-primary focus:bg-surface focus:outline-none"
              />

              {sqlErrorMessage ? (
                <div
                  role="alert"
                  className="rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
                >
                  {sqlErrorMessage}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>
                  Query Results {result ? `(${result.row_count} rows)` : ''}
                </CardTitle>
                <CardDescription>
                  {result
                    ? `Executed in ${result.execution_ms.toFixed(2)} ms (capped at 100 rows)`
                    : 'Run a SELECT query to view live database results'}
                </CardDescription>
              </div>
              {result ? <Badge variant="success">{result.row_count} returned</Badge> : null}
            </CardHeader>
            <CardContent className="p-0">
              {executeSql.isPending ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-9 w-full" />
                  ))}
                </div>
              ) : !result || result.rows.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<TerminalSquare className="h-5 w-5" />}
                    title="No rows returned"
                    description={
                      result
                        ? 'Your query executed cleanly and returned 0 matching rows.'
                        : 'Click Run Query above to execute SQL against your DataSphere database.'
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-background/70">
                        {result.columns.map((col) => (
                          <th
                            key={col}
                            className="px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {result.rows.map((row, rowIdx) => (
                        <tr key={rowIdx} className="hover:bg-primary-soft/50">
                          {result.columns.map((col) => {
                            const val = row[col];
                            return (
                              <td key={col} className="px-4 py-2.5 font-mono text-ink">
                                {val === null || val === undefined ? (
                                  <span className="text-ink-muted">NULL</span>
                                ) : (
                                  String(val)
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
