import { useState, type FormEvent } from 'react';
import { Database, Eye, Plus, Search, Trash2, Upload } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { statusBadgeVariant } from '@/components/ui/badgeUtils';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useCreateDataset,
  useDatasetDetail,
  useDatasetsCatalog,
  useDeleteDataset,
  useUpdateDataset,
  useUploadDataset,
} from '@/features/workspace/ingestionApi';
import { ApiError } from '@/lib/apiClient';
import { formatBytes, formatCompactNumber, formatRelativeTime } from '@/lib/formatters';
import { useUiStore } from '@/stores/uiStore';
import type { DatasetItem } from '@/types/api';

export function DatasetsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [inspectId, setInspectId] = useState<string | null>(null);

  // Upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');

  // Manual register form state
  const [regName, setRegName] = useState('');
  const [regSource, setRegSource] = useState('Enterprise Data Warehouse');
  const [regFormat, setRegFormat] = useState('parquet');
  const [regRecords, setRegRecords] = useState('0');
  const [regDescription, setRegDescription] = useState('');

  const addToast = useUiStore((s) => s.addToast);
  const { data, isLoading } = useDatasetsCatalog({ limit: 50, search, status });
  const detailQuery = useDatasetDetail(inspectId);
  const uploadMutation = useUploadDataset();
  const createMutation = useCreateDataset();
  const updateMutation = useUpdateDataset();
  const deleteMutation = useDeleteDataset();

  const handleUploadSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      addToast({ title: 'Select a CSV, JSON, or JSONL file first', variant: 'warning' });
      return;
    }
    uploadMutation.mutate(
      {
        file: uploadFile,
        name: uploadName,
        description: uploadDescription,
      },
      {
        onSuccess: (created) => {
          addToast({
            title: 'Dataset uploaded',
            description: `${created.name} (${formatCompactNumber(created.record_count)} rows, ${created.columns.length} columns inferred).`,
            variant: 'success',
          });
          setUploadOpen(false);
          setUploadFile(null);
          setUploadName('');
          setUploadDescription('');
          setInspectId(created.id);
        },
        onError: (err) => {
          addToast({
            title: 'Upload failed',
            description: err instanceof ApiError ? err.message : 'Unable to upload dataset file.',
            variant: 'danger',
          });
        },
      },
    );
  };

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regSource.trim()) {
      addToast({ title: 'Dataset name and source are required', variant: 'warning' });
      return;
    }
    createMutation.mutate(
      {
        name: regName.trim(),
        source: regSource.trim(),
        format: regFormat.trim() || 'parquet',
        description: regDescription.trim() || undefined,
        record_count: Math.max(0, Number.parseInt(regRecords, 10) || 0),
        size_bytes: 0,
        status: 'active',
      },
      {
        onSuccess: (created) => {
          addToast({
            title: 'Dataset registered',
            description: `${created.name} added to catalog.`,
            variant: 'success',
          });
          setRegisterOpen(false);
          setRegName('');
          setRegRecords('0');
          setRegDescription('');
        },
        onError: (err) => {
          addToast({
            title: 'Registration failed',
            description: err instanceof ApiError ? err.message : 'Could not register dataset.',
            variant: 'danger',
          });
        },
      },
    );
  };

  const handleDelete = (item: DatasetItem) => {
    deleteMutation.mutate(item.id, {
      onSuccess: () => {
        if (inspectId === item.id) setInspectId(null);
        addToast({
          title: 'Dataset deleted',
          description: `${item.name} removed from catalog.`,
          variant: 'default',
        });
      },
      onError: (err) => {
        addToast({
          title: 'Delete failed',
          description: err instanceof ApiError ? err.message : 'Could not delete dataset.',
          variant: 'danger',
        });
      },
    });
  };

  const columns: ColumnDef<DatasetItem>[] = [
    {
      key: 'name',
      header: 'Dataset',
      render: (row) => (
        <div>
          <button
            type="button"
            onClick={() => setInspectId(row.id)}
            className="text-left font-medium text-ink hover:text-primary"
          >
            {row.name}
          </button>
          <p className="text-xs uppercase text-ink-muted">{row.format}</p>
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      render: (row) => <span className="text-ink-muted">{row.source}</span>,
    },
    {
      key: 'records',
      header: 'Records',
      align: 'right',
      render: (row) => <span className="font-mono text-xs">{formatCompactNumber(row.record_count)}</span>,
    },
    {
      key: 'size',
      header: 'Size',
      align: 'right',
      render: (row) => <span className="font-mono text-xs">{formatBytes(row.size_bytes)}</span>,
    },
    {
      key: 'updated',
      header: 'Updated',
      render: (row) => <span className="text-xs text-ink-muted">{formatRelativeTime(row.updated_at)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setInspectId(row.id)}
            aria-label={`Inspect ${row.name}`}
            className="rounded-md p-1.5 text-ink-muted hover:bg-primary-soft hover:text-primary"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            aria-label={`Delete ${row.name}`}
            className="rounded-md p-1.5 text-ink-muted hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const detail = detailQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Datasets"
        subtitle="Upload CSV/JSON files, inspect inferred schemas, and govern cataloged datasets."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setRegisterOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Register Metadata
            </Button>
            <Button variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              Upload Dataset
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
          <CardTitle>Dataset Catalog ({data?.total ?? 0})</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or source..."
                aria-label="Search datasets"
                className="h-8 w-56 rounded-lg border border-border bg-background pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-primary focus:bg-surface focus:outline-none"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter status"
              className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-ink focus:border-primary focus:bg-surface focus:outline-none"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="validated">Validated</option>
              <option value="processing">Processing</option>
              <option value="error">Error</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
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
                    icon={<Database className="h-5 w-5" />}
                    title="No datasets available"
                    description="Upload a CSV, JSON, or JSONL file to automatically infer its schema and add it to DataSphere."
                    action={
                      <Button variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
                        <Upload className="h-3.5 w-3.5" />
                        Upload First Dataset
                      </Button>
                    }
                  />
                </div>
              }
            />
          )}
        </CardContent>
      </Card>

      {/* Upload File Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Dataset File"
        description="Supports UTF-8 CSV, JSON arrays, or JSONL up to 10 MB with automatic schema inference."
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="dataset-file-input" className="block text-xs font-medium text-ink">
              Select File (.csv, .json, .jsonl)
            </label>
            <input
              id="dataset-file-input"
              type="file"
              accept=".csv,.json,.jsonl"
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null;
                setUploadFile(picked);
                if (picked && !uploadName) {
                  setUploadName(picked.name.replace(/\.[^.]+$/, ''));
                }
              }}
              className="block w-full rounded-lg border border-border bg-background p-2 text-xs text-ink file:mr-3 file:rounded-md file:border-0 file:bg-primary-soft file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-hover"
            />
          </div>

          <Input
            label="Dataset Name (optional)"
            placeholder="e.g. q4_revenue_ledger"
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value)}
          />

          <Input
            label="Description (optional)"
            placeholder="Brief description of dataset contents"
            value={uploadDescription}
            onChange={(e) => setUploadDescription(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={uploadMutation.isPending}>
              <Upload className="h-3.5 w-3.5" />
              Upload & Infer Schema
            </Button>
          </div>
        </form>
      </Modal>

      {/* Register Metadata Modal */}
      <Modal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Register Dataset Metadata"
        description="Catalog an external table or warehouse dataset entry."
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <Input
            label="Dataset Name"
            placeholder="e.g. finance_ledger_gold"
            value={regName}
            onChange={(e) => setRegName(e.target.value)}
            required
          />
          <Input
            label="Source System"
            placeholder="e.g. Enterprise Data Warehouse"
            value={regSource}
            onChange={(e) => setRegSource(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Format"
              placeholder="parquet"
              value={regFormat}
              onChange={(e) => setRegFormat(e.target.value)}
            />
            <Input
              label="Record Count"
              type="number"
              min="0"
              value={regRecords}
              onChange={(e) => setRegRecords(e.target.value)}
            />
          </div>
          <Input
            label="Description"
            placeholder="Optional summary"
            value={regDescription}
            onChange={(e) => setRegDescription(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setRegisterOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={createMutation.isPending}>
              Save Dataset
            </Button>
          </div>
        </form>
      </Modal>

      {/* Dataset Schema & Preview Modal */}
      <Modal
        open={Boolean(inspectId)}
        onClose={() => setInspectId(null)}
        title={detail?.name ?? 'Dataset Inspector'}
        description={
          detail
            ? `${detail.source} • ${detail.format.toUpperCase()} • ${formatCompactNumber(detail.record_count)} rows`
            : 'Loading dataset metadata...'
        }
        className="max-w-3xl"
      >
        {detailQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : detail ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/60 p-3 text-xs">
              <div>
                <span className="text-ink-muted">Status: </span>
                <Badge variant={statusBadgeVariant(detail.status)}>{detail.status}</Badge>
                {detail.description ? (
                  <p className="mt-1.5 text-ink-muted">{detail.description}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Update dataset status"
                  value={detail.status}
                  onChange={(e) =>
                    updateMutation.mutate(
                      { id: detail.id, payload: { status: e.target.value } },
                      {
                        onSuccess: () => {
                          void detailQuery.refetch();
                          addToast({ title: 'Dataset status updated', variant: 'success' });
                        },
                      },
                    )
                  }
                  className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-ink"
                >
                  <option value="active">active</option>
                  <option value="validated">validated</option>
                  <option value="processing">processing</option>
                  <option value="error">error</option>
                  <option value="archived">archived</option>
                </select>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-ink">
                Inferred Schema ({detail.columns.length} columns)
              </p>
              {detail.columns.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  No column schema stored yet. Upload a CSV/JSON/JSONL file to infer columns automatically.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {detail.columns.map((col) => (
                    <span
                      key={col.name}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-ink"
                    >
                      <span className="font-semibold">{col.name}</span>
                      <span className="text-primary">{col.dtype}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {detail.preview_rows.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-semibold text-ink">
                  Sample Preview ({detail.preview_rows.length} rows)
                </p>
                <div className="max-h-56 overflow-auto rounded-lg border border-border">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-background">
                        {detail.columns.map((col) => (
                          <th key={col.name} className="px-3 py-2 font-mono text-[11px] text-ink-muted">
                            {col.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {detail.preview_rows.map((r, idx) => (
                        <tr key={idx}>
                          {detail.columns.map((col) => (
                            <td key={col.name} className="px-3 py-2 font-mono text-[11px] text-ink">
                              {r[col.name] !== undefined && r[col.name] !== null
                                ? String(r[col.name])
                                : 'NULL'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
