import { translateValidation } from '../../lib/format';
import { useI18n } from '../../context/I18nContext';
import { cn } from '../../lib/cn';

export function Field({ label, error, children, hint }) {
  const { t } = useI18n();
  const message = error ? translateValidation(t, error.message) : '';
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium text-ink">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
      {message ? <span className="block text-danger" role="alert">{message}</span> : null}
    </label>
  );
}

export const controlClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-electric';

export function TextInput({ error, className, ...props }) {
  return <input className={cn(controlClass, error && 'border-danger', className)} {...props} />;
}

export function TextArea({ error, className, ...props }) {
  return <textarea className={cn(controlClass, 'min-h-24', error && 'border-danger', className)} {...props} />;
}

export function SelectInput({ error, className, children, ...props }) {
  return (
    <select className={cn(controlClass, error && 'border-danger', className)} {...props}>
      {children}
    </select>
  );
}
