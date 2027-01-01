import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 w-full animate-pulse rounded-lg border border-edge bg-deep"
        />
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neonRose/45 bg-neonRose-dim px-4 py-3 text-sm text-softWhite"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0 text-neonRose" strokeWidth={1.75} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-md border border-neonRose/50 bg-deep px-3 py-1 text-xs font-medium text-softWhite transition-colors hover:border-neonRose hover:bg-neonRose/20"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="surface-card flex flex-col items-start gap-3 p-8">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cerulean/40 bg-cerulean-dim text-cerulean-electric">
        <Inbox className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <div>
        <h3 className="text-base font-semibold text-softWhite">{title}</h3>
        <p className="mt-1 max-w-md text-sm text-mutedGrey">{description}</p>
      </div>
      {action}
    </div>
  );
}
