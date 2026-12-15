import { Moon, Sun } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggle({ labelled = false }) {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();

  return (
    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label={t('settings.appearance')}>
      <button
        type="button"
        aria-pressed={theme === 'light'}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold ${theme === 'light' ? 'bg-navy text-white' : 'text-muted hover:text-ink'}`}
        onClick={() => setTheme('light')}
      >
        <Sun size={15} />
        {labelled || theme === 'light' ? <span className={labelled ? '' : 'hidden sm:inline'}>{t('settings.light')}</span> : null}
      </button>
      <button
        type="button"
        aria-pressed={theme === 'dark'}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold ${theme === 'dark' ? 'bg-electric text-white' : 'text-muted hover:text-ink'}`}
        onClick={() => setTheme('dark')}
      >
        <Moon size={15} />
        {labelled || theme === 'dark' ? <span className={labelled ? '' : 'hidden sm:inline'}>{t('settings.dark')}</span> : null}
      </button>
    </div>
  );
}
