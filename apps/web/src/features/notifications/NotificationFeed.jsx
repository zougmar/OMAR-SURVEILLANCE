import { useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { useSocket } from '../../context/SocketContext';
import { formatTime } from '../../lib/format';
import { notificationsApi } from '../../services/resources';

export function NotificationFeed() {
  const { t, language } = useI18n();
  const { subscribe } = useSocket();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  async function load() {
    const [list, count] = await Promise.all([
      notificationsApi.list(),
      notificationsApi.unreadCount(),
    ]);
    setItems(list || []);
    setUnread(count || 0);
  }

  useEffect(() => {
    load().catch(() => {});
    const timer = setInterval(() => {
      load().catch(() => {});
    }, 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => subscribe('notification:new', (payload) => {
    if (!payload?.id) return;
    setItems((current) => (current.some((item) => item.id === payload.id) ? current : [payload, ...current].slice(0, 20)));
    if (!payload.readAt) setUnread((count) => count + 1);
  }), [subscribe]);

  async function markOne(item) {
    if (item.readAt) return;
    setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry)));
    setUnread((count) => Math.max(0, count - 1));
    try {
      await notificationsApi.markRead(item.id);
    } catch {
      load().catch(() => {});
    }
  }

  async function markAll() {
    setItems((current) => current.map((entry) => ({ ...entry, readAt: entry.readAt || new Date().toISOString() })));
    setUnread(0);
    try {
      await notificationsApi.markAllRead();
    } catch {
      load().catch(() => {});
    }
  }

  return (
    <article className="rounded-2xl bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">{t('notifications.title')}</h2>
        {unread > 0 ? (
          <button type="button" className="text-xs font-semibold text-electric" onClick={markAll}>
            {t('notifications.markAllRead')}
          </button>
        ) : null}
      </div>
      <ul className="mt-4 max-h-96 overflow-y-auto">
        {items.length === 0 ? <li className="text-sm text-muted">{t('notifications.empty')}</li> : null}
        {items.map((item) => (
          <li key={item.id} className="border-b border-slate-200 last:border-0">
            <button
              type="button"
              className={`block w-full py-3 text-start ${item.readAt ? '' : 'bg-canvas'}`}
              onClick={() => markOne(item)}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0 break-words text-sm font-semibold text-ink">{t(item.titleKey)}</span>
                <time className="shrink-0 text-xs text-muted" dateTime={item.createdAt}>{formatTime(item.createdAt, language)}</time>
              </span>
              <span className="mt-1 block break-words text-sm text-muted">{t(item.bodyKey, item.params || {})}</span>
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}
