import { PERMISSIONS, ROLES, hasAnyPermission } from '@omar/shared';
import {
  CalendarDays,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  MapPin,
  QrCode,
  Settings,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/cn';
import { BrandMark } from '../shared/BrandMark';

const items = [
  { to: '/', label: 'nav.dashboard', icon: LayoutDashboard, permissions: [PERMISSIONS.VIEW_DASHBOARD], end: true },
  { to: '/calendar', label: 'nav.calendar', icon: CalendarDays, roles: [ROLES.OWNER] },
  { to: '/attendance', label: 'nav.attendance', icon: QrCode, permissions: [PERMISSIONS.CHECK_IN_OUT] },
  { to: '/dashboard/live-tracking', label: 'nav.liveTracking', icon: MapPin, permissions: [PERMISSIONS.VIEW_LIVE_TRACKING] },
  { to: '/employees', label: 'nav.employees', icon: Users, permissions: [PERMISSIONS.VIEW_EMPLOYEE_DIRECTORY, PERMISSIONS.MANAGE_EMPLOYEES] },
  { to: '/projects', label: 'nav.projects', icon: FolderKanban, permissions: [PERMISSIONS.VIEW_ALL_PROJECTS, PERMISSIONS.VIEW_ASSIGNED_PROJECTS] },
  { to: '/teams', label: 'nav.teams', icon: UsersRound, permissions: [PERMISSIONS.VIEW_TEAMS, PERMISSIONS.MANAGE_TEAMS] },
  { to: '/tasks', label: 'nav.tasks', icon: ListTodo, permissions: [PERMISSIONS.VIEW_ASSIGNED_TASKS, PERMISSIONS.ASSIGN_TASKS] },
  { to: '/settings', label: 'nav.settings', icon: Settings },
];

export function Sidebar({ open, onClose }) {
  const { t, direction } = useI18n();
  const { user } = useAuth();
  const visible = items.filter((item) => {
    if (item.roles && !item.roles.includes(user?.role)) return false;
    return !item.permissions || hasAnyPermission(user?.role, item.permissions);
  });

  return (
    <>
      {open ? <button type="button" className="fixed inset-0 z-30 bg-navy/40 lg:hidden" aria-label={t('common.closeMenu')} onClick={onClose} /> : null}
      <aside
        className={cn(
          'fixed inset-y-0 z-40 flex w-[min(18rem,calc(100vw-2.5rem))] flex-col overflow-y-auto bg-navy text-white transition-transform lg:static lg:w-72 lg:translate-x-0',
          'start-0',
          open ? 'translate-x-0' : direction === 'rtl' ? 'translate-x-full' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <BrandMark light />
          <button type="button" className="rounded-lg p-2 text-slate-300 lg:hidden" onClick={onClose} aria-label={t('common.closeMenu')}>
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label={t('common.menu')}>
          {visible.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white',
                  isActive && 'bg-electric text-white hover:bg-electric',
                )}
              >
                <Icon size={18} />
                {t(item.label)}
              </NavLink>
            );
          })}
        </nav>
        <p className="px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-slate-400">{user ? t(`roles.${user.role}`) : null}</p>
      </aside>
    </>
  );
}
