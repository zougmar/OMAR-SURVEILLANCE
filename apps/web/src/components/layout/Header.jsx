import { Menu } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { BrandMark } from '../shared/BrandMark';
import { LanguageSwitcher } from '../shared/LanguageSwitcher';
import { ThemeToggle } from '../shared/ThemeToggle';
import { SocketStatus } from '../shared/SocketStatus';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

export function Header({ onMenu }) {
  const { t, setLanguage } = useI18n();
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-canvas/90 px-4 py-3 backdrop-blur md:px-6">
      <div className="flex items-center gap-3">
        <button type="button" className="rounded-xl p-2 text-ink hover:bg-white lg:hidden" onClick={onMenu} aria-label={t('common.openMenu')}>
          <Menu size={20} />
        </button>
        <BrandMark />
        <SocketStatus />
      </div>
      <div className="flex items-center gap-3">
        <NotificationBell />
        <ThemeToggle />
        <LanguageSwitcher onChange={setLanguage} />
        <UserMenu />
      </div>
    </header>
  );
}
