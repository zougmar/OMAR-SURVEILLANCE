import { Outlet } from 'react-router-dom';
import { BrandMark } from '../components/shared/BrandMark';
import { LanguageSwitcher } from '../components/shared/LanguageSwitcher';
import { ThemeToggle } from '../components/shared/ThemeToggle';
import { useI18n } from '../context/I18nContext';

export function AuthLayout() {
  const { t, setLanguage } = useI18n();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-navy p-10 text-white lg:flex">
        <BrandMark light />
        <div>
          <p className="text-3xl font-semibold leading-tight">{t('app.name')}</p>
          <p className="mt-3 max-w-md text-slate-300">{t('app.tagline')}</p>
        </div>
        <p className="text-sm text-slate-400">CCTV · Security · Networking · Maintenance</p>
      </section>
      <section className="flex flex-col px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="lg:hidden"><BrandMark /></div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher onChange={setLanguage} />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
