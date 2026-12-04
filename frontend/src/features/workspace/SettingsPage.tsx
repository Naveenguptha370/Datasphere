import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Server, Shield, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { statusBadgeVariant } from '@/components/ui/badgeUtils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { apiRequest } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import type { HealthResponse } from '@/types/api';

export function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const activeWorkspace = useUiStore((s) => s.activeWorkspace);

  const healthQuery = useQuery({
    queryKey: ['system', 'health'],
    queryFn: () => apiRequest<HealthResponse>('/health', { skipAuth: true }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Account identity, workspace context, and live backend diagnostics."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>User Profile</CardTitle>
              <CardDescription>Authenticated identity from /api/v1/auth/me</CardDescription>
            </div>
            <UserCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="text-ink-muted">Full Name</span>
              <span className="font-medium text-ink">{user?.full_name ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="text-ink-muted">Email</span>
              <span className="font-medium text-ink">{user?.email ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="text-ink-muted">Role</span>
              <Badge variant="primary">{user?.role ?? 'analyst'}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Active Workspace</span>
              <span className="font-medium text-ink">{activeWorkspace}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Platform Diagnostics</CardTitle>
              <CardDescription>Live API & database status from /api/v1/health</CardDescription>
            </div>
            <Server className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {healthQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
              </div>
            ) : healthQuery.isError ? (
              <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-danger">
                Unable to query backend health endpoint.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span className="text-ink-muted">Service Status</span>
                  <Badge variant={statusBadgeVariant(healthQuery.data?.status ?? 'degraded')}>
                    {healthQuery.data?.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span className="text-ink-muted">
                    Database ({healthQuery.data?.database_engine ?? 'SQLAlchemy'})
                  </span>
                  <Badge variant={statusBadgeVariant(healthQuery.data?.database ?? 'disconnected')}>
                    {healthQuery.data?.database}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span className="text-ink-muted">Environment</span>
                  <span className="font-mono text-ink">{healthQuery.data?.environment}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">API Version</span>
                  <span className="font-mono text-ink">{healthQuery.data?.version}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Security Standards</CardTitle>
            <CardDescription>Authentication and secret management principles</CardDescription>
          </div>
          <Shield className="h-4 w-4 text-primary" />
        </CardHeader>
        <CardContent className="grid gap-3 text-xs text-ink-muted sm:grid-cols-3">
          <div className="flex items-start gap-2 rounded-lg border border-border bg-background/60 p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <span>Passwords are salted and hashed with bcrypt before persistence.</span>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-border bg-background/60 p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <span>Bearer JWT access tokens enforce automatic expiration on protected routes.</span>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-border bg-background/60 p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <span>Database credentials stay isolated in server-side environment variables.</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
