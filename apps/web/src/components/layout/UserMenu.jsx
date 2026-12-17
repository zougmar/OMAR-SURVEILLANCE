import { formatPersonName } from '@omar/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../hooks/useAuth';
import { Avatar } from '../shared/Avatar';
import { LanguageSwitcher } from '../shared/LanguageSwitcher';
import { ThemeToggle } from '../shared/ThemeToggle';
import { ConfirmDialog } from '../ui/Dialog';

export function UserMenu() {
  const { t, setLanguage } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = formatPersonName(user?.employee) || user?.email;

  async function confirmLogout() {
    setBusy(true);
    await logout();
    setBusy(false);
    setConfirm(false);
    navigate('/login');
  }

  return (
    <div className="relative">
      <button type="button" className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-100" onClick={() => setOpen((value) => !value)} aria-haspopup="menu" aria-expanded={open}>
        <Avatar name={name} image={user?.employee?.profileImage} />
        <span className="hidden text-start sm:block">
          <span className="block text-sm font-semibold text-ink">{name}</span>
          <span className="block text-xs text-muted">{user ? t(`roles.${user.role}`) : ''}</span>
        </span>
      </button>
      {open ? (
        <div role="menu" className="fixed inset-x-3 top-[4.25rem] z-30 rounded-xl bg-white p-1 shadow-card ring-1 ring-slate-100 md:absolute md:inset-x-auto md:end-0 md:top-auto md:mt-2 md:w-60">
          <div className="space-y-2 border-b border-slate-100 p-2 md:hidden">
            <LanguageSwitcher className="w-full" onChange={setLanguage} />
            <ThemeToggle labelled />
          </div>
          <button type="button" role="menuitem" className="block w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-slate-50" onClick={() => { setOpen(false); navigate('/settings'); }}>
            {t('nav.settings')}
          </button>
          <button type="button" role="menuitem" className="block w-full rounded-lg px-3 py-2 text-start text-sm text-danger hover:bg-red-50" onClick={() => { setOpen(false); setConfirm(true); }}>
            {t('common.logout')}
          </button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirm}
        title={t('auth.logoutTitle')}
        body={t('auth.logoutBody')}
        confirmLabel={t('common.logout')}
        busy={busy}
        onClose={() => setConfirm(false)}
        onConfirm={confirmLogout}
      />
    </div>
  );
}
