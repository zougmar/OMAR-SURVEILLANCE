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
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-canvas/95 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur md:px-6">
      <div className="flex items-center justify-between gap-2 py-2 md:py-3">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" className="shrink-0 rounded-xl p-2 text-ink hover:bg-white lg:hidden" onClick={onMenu} aria-label={t('common.openMenu')}>
            <Menu size={20} />
          </button>
          <span className="sm:hidden"><BrandMark compact /></span>
          <span className="hidden min-w-0 sm:block"><BrandMark /></span>
          <span className="hidden md:inline-flex"><SocketStatus /></span>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NotificationBell />
          <span className="hidden md:block"><ThemeToggle /></span>
          <span className="hidden md:block"><LanguageSwitcher onChange={setLanguage} /></span>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
