import { PageHeader } from '../components/ui/PageHeader';
import { useI18n } from '../context/I18nContext';
import { ShiftPresence } from '../features/attendance/ShiftPresence';

export function AttendancePage() {
  const { t } = useI18n();
  return (
    <section>
      <PageHeader title={t('attendance.title')} subtitle={t('attendance.subtitle')} />
      <ShiftPresence />
    </section>
  );
}
