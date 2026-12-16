import { useI18n } from '../../context/I18nContext';
import { useSocket } from '../../context/SocketContext';

export function SocketStatus() {
  const { connected, available } = useSocket();
  const { t } = useI18n();
  if (!available) return null;
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted">
      <span className={`h-2 w-2 rounded-full ${connected ? 'bg-success' : 'bg-slate-300'}`} />
      {connected ? t('common.connected') : t('common.disconnected')}
    </span>
  );
}
