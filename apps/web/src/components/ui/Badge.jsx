import { cn } from '../../lib/cn';

const tones = {
  neutral: 'bg-slate-100 text-slate-700',
  info: 'bg-blue-50 text-electric',
  success: 'bg-green-50 text-success',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-danger',
};

const statusTone = {
  active: 'success',
  inactive: 'neutral',
  on_leave: 'warning',
  terminated: 'danger',
  draft: 'neutral',
  planned: 'info',
  in_progress: 'info',
  on_hold: 'warning',
  completed: 'success',
  cancelled: 'danger',
  todo: 'neutral',
  blocked: 'danger',
  checked_in: 'success',
  checked_out: 'info',
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  urgent: 'danger',
};

export function Badge({ children, tone = 'neutral' }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone] || tones.neutral)}>
      {children}
    </span>
  );
}

export function StatusBadge({ value, label }) {
  return <Badge tone={statusTone[value] || 'neutral'}>{label || value}</Badge>;
}
