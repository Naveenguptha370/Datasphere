import { Activity } from 'lucide-react';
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
import { formatRelativeTime } from '@/lib/formatters';
import type { WorkspaceActivityItem } from '@/types/api';

interface RecentActivityCardProps {
  activities: WorkspaceActivityItem[];
  isLoading: boolean;
}

export function RecentActivityCard({ activities, isLoading }: RecentActivityCardProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest workspace and governance events</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full" />
            ))}
          </div>
        ) : activities.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-5 w-5" />}
            title="No workspace activity yet"
            description="User registrations, dataset validations, and pipeline events will appear here."
          />
        ) : (
          <ul className="space-y-3">
            {activities.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background/50 p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-ink">{item.action}</span>
                    <Badge variant={statusBadgeVariant(item.status)}>{item.resource_type}</Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-ink">
                    {item.resource_name}
                    <span className="text-ink-muted"> • by {item.actor_name}</span>
                  </p>
                  {item.details ? (
                    <p className="mt-0.5 text-[11px] text-ink-muted">{item.details}</p>
                  ) : null}
                </div>
                <span className="shrink-0 text-[11px] text-ink-muted">
                  {formatRelativeTime(item.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
