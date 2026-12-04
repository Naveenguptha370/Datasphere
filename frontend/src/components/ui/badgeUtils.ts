import type { BadgeProps } from '@/components/ui/Badge';

export function statusBadgeVariant(status: string): BadgeProps['variant'] {
  const normalized = status.toLowerCase();
  if (
    ['active', 'validated', 'succeeded', 'success', 'production', 'connected', 'healthy'].includes(
      normalized,
    )
  ) {
    return 'success';
  }
  if (['processing', 'running', 'staging', 'info', 'queued'].includes(normalized)) {
    return 'primary';
  }
  if (['warning', 'paused', 'draft'].includes(normalized)) {
    return 'warning';
  }
  if (['error', 'failed', 'danger', 'disconnected', 'degraded'].includes(normalized)) {
    return 'danger';
  }
  return 'neutral';
}
