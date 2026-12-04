import { Clock, PlayCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { statusBadgeVariant } from '@/components/ui/badgeUtils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCompactNumber, formatDuration, formatRelativeTime } from '@/lib/formatters';
import type { PipelineActivityItem } from '@/types/api';

interface PipelineActivityCardProps {
  runs: PipelineActivityItem[];
  isLoading: boolean;
}

export function PipelineActivityCard({ runs, isLoading }: PipelineActivityCardProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>Pipeline Activity</CardTitle>
          <CardDescription>Recent ETL executions and current run statuses</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-14 w-full" />
            ))}
          </div>
        ) : runs.length === 0 ? (
          <EmptyState
            icon={<PlayCircle className="h-5 w-5" />}
            title="No pipeline executions yet"
            description="Execute a pipeline or run the development seed script to view execution history."
          />
        ) : (
          <ul className="divide-y divide-border">
            {runs.map((run) => (
              <li
                key={run.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{run.pipeline_name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span>{formatCompactNumber(run.records_processed)} records</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDuration(run.duration_seconds)}
                    </span>
                    <span>•</span>
                    <span>{formatRelativeTime(run.started_at)}</span>
                  </div>
                </div>
                <Badge variant={statusBadgeVariant(run.status)}>{run.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
