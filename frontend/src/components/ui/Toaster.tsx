import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useUiStore, type ToastVariant } from '@/stores/uiStore';
import { cn } from '@/lib/cn';

const variantStyles: Record<ToastVariant, string> = {
  default: 'border-border bg-surface text-ink',
  success: 'border-success/30 bg-surface text-ink',
  warning: 'border-warning/40 bg-surface text-ink',
  danger: 'border-danger/40 bg-surface text-ink',
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === 'success') return <CheckCircle2 className="h-4 w-4 text-success" />;
  if (variant === 'warning') return <AlertTriangle className="h-4 w-4 text-warning" />;
  if (variant === 'danger') return <AlertCircle className="h-4 w-4 text-danger" />;
  return <Info className="h-4 w-4 text-primary" />;
}

export function Toaster() {
  const { toasts, dismissToast } = useUiStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start gap-3 rounded-lg border p-3.5 shadow-elevated',
            variantStyles[toast.variant],
          )}
        >
          <span className="mt-0.5 shrink-0">
            <ToastIcon variant={toast.variant} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink">{toast.title}</p>
            {toast.description ? (
              <p className="mt-0.5 text-xs text-ink-muted">{toast.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-ink-muted hover:bg-primary-soft hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
