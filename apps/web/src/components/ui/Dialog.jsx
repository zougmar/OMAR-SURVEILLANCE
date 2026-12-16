import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { Button } from './Button';

export function Dialog({ open, title, description, onClose, children, footer, className = '', width = 'max-w-xl', scroll = true }) {
  const { t } = useI18n();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector('input, select, textarea, button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button type="button" className="absolute inset-0 bg-navy/50" aria-label={t('common.close')} onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`relative z-10 flex w-full flex-col rounded-2xl bg-white p-6 shadow-card ${scroll ? 'max-h-[90vh] overflow-y-auto' : 'h-[min(44rem,90vh)] overflow-hidden'} ${width} ${className}`}
      >
        <div className="mb-5 flex shrink-0 items-start justify-between gap-4">
          <div>
            <h2 id="dialog-title" className="text-lg font-semibold text-ink">{title}</h2>
            {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
          </div>
          <button type="button" className="rounded-lg p-2 text-muted hover:bg-slate-100" onClick={onClose} aria-label={t('common.close')}>
            <X size={18} />
          </button>
        </div>
        <div className={scroll ? '' : 'flex min-h-0 flex-1 flex-col'}>{children}</div>
        {footer ? <div className="mt-6 flex justify-end gap-3">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onClose, busy, tone = 'danger' }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      title={title}
      description={body}
      onClose={onClose}
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button tone={tone} busy={busy} onClick={onConfirm}>{confirmLabel || t('common.confirm')}</Button>
        </>
      )}
    />
  );
}
