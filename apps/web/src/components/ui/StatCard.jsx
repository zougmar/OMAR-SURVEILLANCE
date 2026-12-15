import { cn } from '../../lib/cn';

const tones = {
  electric: 'bg-blue-50 text-electric',
  success: 'bg-green-50 text-success',
  warning: 'bg-amber-50 text-warning',
  navy: 'bg-electric/10 text-electric',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'electric' }) {
  return (
    <article className="rounded-2xl bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon ? (
          <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tones[tone] || tones.electric)}>
            <Icon size={18} />
          </span>
        ) : null}
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-2 text-xs text-muted">{hint}</p> : null}
    </article>
  );
}
