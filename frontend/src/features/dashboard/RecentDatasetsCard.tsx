import { useState } from 'react';
import { Database, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { statusBadgeVariant } from '@/components/ui/badgeUtils';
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
import { useDashboardDatasets } from '@/features/dashboard/dashboardApi';
import { formatBytes, formatCompactNumber, formatRelativeTime } from '@/lib/formatters';
import type { DatasetItem } from '@/types/api';

const STATUS_OPTIONS = ['all', 'active', 'validated', 'processing', 'error'];

export function RecentDatasetsCard() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const { data, isLoading } = useDashboardDatasets({
    limit: 8,
    search,
    status,
  });

  const columns: ColumnDef<DatasetItem>[] = [
    {
      key: 'name',
      header: 'Dataset Name',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-muted uppercase">{row.format}</p>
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
      render: (row) => (
        <div className="font-mono text-xs">
          <p className="font-medium text-ink">{formatCompactNumber(row.record_count)}</p>
          <p className="text-ink-muted">{formatBytes(row.size_bytes)}</p>
        </div>
      ),
    },
    {
      key: 'updated_at',
      header: 'Last Updated',
      render: (row) => <span className="text-xs text-ink-muted">{formatRelativeTime(row.updated_at)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>,
    },
  ];

  return (
    <Card>
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
        <div>
          <CardTitle>Recent Datasets</CardTitle>
          <CardDescription>Cataloged datasets queried from the backend database</CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter datasets..."
              aria-label="Filter recent datasets"
              className="h-8 w-44 rounded-lg border border-border bg-background pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-primary focus:bg-surface focus:outline-none"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter datasets by status"
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-ink focus:border-primary focus:bg-surface focus:outline-none"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === 'all' ? 'All statuses' : option.charAt(0).toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={data?.items ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <div className="p-5">
                <EmptyState
                  icon={<Database className="h-5 w-5" />}
                  title="No datasets found"
                  description={
                    search || status !== 'all'
                      ? 'No cataloged datasets match your current search or status filter.'
                      : 'Your workspace has no datasets yet. Connect a data source or run the development seed script.'
                  }
                />
              </div>
            }
          />
        )}
      </CardContent>
    </Card>
  );
}
