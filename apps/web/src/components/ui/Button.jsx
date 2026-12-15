import { cn } from '../../lib/cn';

const tones = {
  primary: 'bg-electric text-white hover:bg-blue-700',
  secondary: 'bg-white text-ink ring-1 ring-slate-200 hover:bg-slate-50',
  danger: 'bg-danger text-white hover:bg-red-700',
  ghost: 'bg-transparent text-ink hover:bg-slate-100',
  navy: 'bg-navy text-white hover:bg-slate-900',
};

export function Button({
  children,
  tone = 'primary',
  type = 'button',
  className,
  busy = false,
  disabled,
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
        tones[tone],
        className,
      )}
      disabled={disabled || busy}
      {...props}
    >
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" /> : null}
      {children}
    </button>
  );
}
