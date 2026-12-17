import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { Button } from './Button';

export function Dialog({ open, title, description, onClose, children, footer, className = '', width = 'max-w-xl', scroll = true, layer = 'z-50' }) {
  const { t } = useI18n();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector('textarea, input:not([type="file"]), select')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className={`fixed inset-0 ${layer} flex items-end justify-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:items-center sm:p-4`} onMouseDown={(event) => event.stopPropagation()}>
      <button type="button" className="absolute inset-0 bg-navy/50" aria-label={t('common.close')} onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`relative z-10 flex w-full max-w-full flex-col rounded-2xl bg-white p-4 shadow-card sm:p-6 ${scroll ? 'max-h-[calc(100dvh-1rem)] overflow-y-auto' : 'h-[min(44rem,calc(100dvh-1rem))] overflow-hidden'} ${width} ${className}`}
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
        {footer ? <div className="mt-6 flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">{footer}</div> : null}
      </div>
    </div>,
    document.body,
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
