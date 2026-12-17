import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Sidebar } from '../components/layout/Sidebar';
import { useI18n } from '../context/I18nContext';

export function AppLayout() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-canvas lg:flex">
      <a className="skip-link" href="#main">{t('common.menu')}</a>
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setOpen(true)} />
        <main id="main" className="min-w-0 flex-1 overflow-x-clip px-3 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-4 md:px-6 md:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
