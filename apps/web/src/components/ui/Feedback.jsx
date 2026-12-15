import { AlertTriangle, Inbox } from 'lucide-react';
import { Button } from './Button';

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200 ${className}`} />;
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-muted">
        <Inbox size={22} />
      </span>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description ? <p className="mt-2 max-w-md text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, description, onRetry, retryLabel }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center" role="alert">
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-danger">
        <AlertTriangle size={22} />
      </span>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description ? <p className="mt-2 max-w-md text-sm text-muted">{description}</p> : null}
      {onRetry ? <Button className="mt-5" onClick={onRetry}>{retryLabel}</Button> : null}
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-12" />)}
    </div>
  );
}
