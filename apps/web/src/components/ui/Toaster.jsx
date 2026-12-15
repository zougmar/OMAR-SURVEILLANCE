import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

const tones = {
  info: 'border-electric',
  success: 'border-success',
  danger: 'border-danger',
};

export function Toaster({ toasts, onDismiss }) {
  return (
    <div className="pointer-events-none fixed bottom-4 end-4 z-[60] flex w-[min(100%-2rem,22rem)] flex-col gap-2" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={cn('pointer-events-auto flex items-start justify-between gap-3 rounded-xl border-s-4 bg-white px-4 py-3 text-sm shadow-card', tones[toast.tone] || tones.info)}>
          <p className="text-ink">{toast.message}</p>
          <button type="button" className="text-muted" onClick={() => onDismiss(toast.id)} aria-label="Close">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
