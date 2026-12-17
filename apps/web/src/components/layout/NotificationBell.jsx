import { Bell } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { useSocket } from '../../context/SocketContext';
import { formatTime } from '../../lib/format';
import { notificationsApi } from '../../services/resources';

export function NotificationBell() {
  const { t, language } = useI18n();
  const { subscribe } = useSocket();
  const panel = useRef(null);
  const [open, setOpen] = useState(false);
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

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) {
      if (!panel.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [open]);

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
    <div className="relative" ref={panel}>
      <button
        type="button"
        className="relative rounded-xl p-2 text-ink hover:bg-white"
        aria-label={t('notifications.title')}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={20} />
        {unread > 0 ? (
          <span className="absolute end-1 top-1 grid min-w-4 place-items-center rounded-full bg-electric px-1 text-[10px] font-semibold leading-4 text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="fixed inset-x-3 top-[4.25rem] z-30 overflow-hidden rounded-2xl bg-white shadow-card sm:absolute sm:inset-x-auto sm:end-0 sm:top-auto sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <p className="text-sm font-semibold text-ink">{t('notifications.title')}</p>
            {unread > 0 ? (
              <button type="button" className="text-xs font-semibold text-electric" onClick={markAll}>
                {t('notifications.markAllRead')}
              </button>
            ) : null}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 ? <li className="px-4 py-6 text-sm text-muted">{t('notifications.empty')}</li> : null}
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`block w-full px-4 py-3 text-start hover:bg-canvas ${item.readAt ? '' : 'bg-canvas'}`}
                  onClick={() => markOne(item)}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold text-ink">{t(item.titleKey)}</span>
                    <time className="shrink-0 text-xs text-muted" dateTime={item.createdAt}>{formatTime(item.createdAt, language)}</time>
                  </span>
                  <span className="mt-1 block text-sm text-muted">{t(item.bodyKey, item.params || {})}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
