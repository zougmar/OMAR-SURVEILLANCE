import { ROLES, resolveErrorMessage } from '@omar/shared';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { ErrorState, Skeleton } from '../components/ui/Feedback';
import { PageHeader } from '../components/ui/PageHeader';
import { useI18n } from '../context/I18nContext';
import { useAuth } from '../hooks/useAuth';
import { formatTime, localDate } from '../lib/format';
import { dashboardApi } from '../services/resources';

function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split('-').map(Number);
  const next = new Date(year, monthNumber - 1 + delta, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

function monthCells(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const first = new Date(year, monthNumber - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(year, monthNumber, 0).getDate();
  const cells = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= count; day += 1) {
    cells.push(`${month}-${String(day).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function weekdayLabels(language) {
  const locale = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';
  return Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2026, 0, 5 + index)));
}

function dayLabel(date, language) {
  const [year, monthNumber, day] = date.split('-').map(Number);
  const locale = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(year, monthNumber - 1, day));
}

function monthLabel(month, language) {
  const [year, monthNumber] = month.split('-').map(Number);
  const locale = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year, monthNumber - 1, 1));
}

export function CalendarPage() {
  const { t, language, direction } = useI18n();
  const { user } = useAuth();
  const today = localDate();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(null);
  const board = useQuery({
    queryKey: ['calendar', month],
    queryFn: () => dashboardApi.calendar(month),
    enabled: user?.role === ROLES.OWNER,
  });
  const day = useQuery({
    queryKey: ['calendar', 'day', selected],
    queryFn: () => dashboardApi.calendarDay(selected),
    enabled: user?.role === ROLES.OWNER && Boolean(selected) && selected.startsWith(month),
  });

  const byDate = useMemo(
    () => new Map((board.data?.days || []).map((item) => [item.date, item])),
    [board.data],
  );
  const cells = monthCells(month);
  const weekdays = weekdayLabels(language);
  const PreviousIcon = direction === 'rtl' ? ChevronRight : ChevronLeft;
  const NextIcon = direction === 'rtl' ? ChevronLeft : ChevronRight;

  if (user && user.role !== ROLES.OWNER) return <Navigate to="/" replace />;

  function openMonth(nextMonth) {
    setMonth(nextMonth);
    setSelected(null);
  }

  function openDay(date) {
    setSelected(date);
  }

  return (
    <section className="space-y-6">
      <PageHeader title={t('calendar.title')} subtitle={t('calendar.hint')} />
      <div className="rounded-2xl bg-white p-4 shadow-card sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Button tone="secondary" aria-label={t('calendar.previous')} onClick={() => openMonth(shiftMonth(month, -1))}>
            <PreviousIcon size={16} />
          </Button>
          <h2 className="text-lg font-semibold capitalize text-ink">{monthLabel(month, language)}</h2>
          <Button tone="secondary" aria-label={t('calendar.next')} onClick={() => openMonth(shiftMonth(month, 1))}>
            <NextIcon size={16} />
          </Button>
        </div>
        {board.isLoading ? <Skeleton className="h-80" /> : null}
        {board.isError ? (
          <ErrorState title={t('common.errorTitle')} description={resolveErrorMessage(board.error, t)} onRetry={() => board.refetch()} retryLabel={t('common.retry')} />
        ) : null}
        {!board.isLoading && !board.isError ? (
          <div className="grid grid-cols-7 gap-1 text-sm">
            {weekdays.map((label) => (
              <div key={label} className="truncate px-0.5 py-2 text-center text-[10px] font-semibold text-muted sm:px-1 sm:text-xs">{label}</div>
            ))}
            {cells.map((date, index) => {
              if (!date) return <div key={`empty-${index}`} />;
              const summary = byDate.get(date);
              const active = date === selected;
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => openDay(date)}
                  className={`min-h-12 rounded-lg px-1 py-1 text-start sm:min-h-20 sm:rounded-xl sm:px-2 sm:py-2 ${active ? 'bg-electric text-white' : 'hover:bg-canvas'} ${date === today && !active ? 'ring-1 ring-electric' : ''}`}
                >
                  <span className="block text-center text-sm font-semibold sm:text-start">{Number(date.slice(-2))}</span>
                  <span className="mt-1 flex justify-center gap-1 sm:hidden">
                    {summary?.tasks ? <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-electric'}`} /> : null}
                    {summary?.present ? <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-blue-100' : 'bg-success'}`} /> : null}
                  </span>
                  <span className={`mt-1 hidden text-[11px] sm:block ${active ? 'text-blue-100' : 'text-muted'}`}>{t('calendar.tasksDue', { count: summary?.tasks || 0 })}</span>
                  <span className={`hidden text-[11px] sm:block ${active ? 'text-blue-100' : 'text-muted'}`}>{t('calendar.presentShort', { count: summary?.present || 0 })}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <Dialog
        open={Boolean(selected)}
        title={selected ? dayLabel(selected, language) : ''}
        description={t('calendar.subtitle')}
        onClose={() => setSelected(null)}
        width="max-w-4xl"
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">{t('calendar.dayTasks')}</h3>
            {day.isLoading ? <Skeleton className="mt-4 h-24" /> : null}
            {day.isError ? <p className="mt-3 text-sm text-danger">{resolveErrorMessage(day.error, t)}</p> : null}
            {!day.isLoading && !day.isError && (day.data?.tasks || []).length === 0 ? <p className="mt-3 text-sm text-muted">{t('calendar.noTasks')}</p> : null}
            <ul className="mt-3 space-y-3">
              {(day.data?.tasks || []).map((task) => (
                <li key={task.id} className="rounded-xl bg-canvas px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">{task.title}</p>
                      <p className="text-xs text-muted">{task.project ? `${task.project.projectCode} · ${task.project.title}` : '—'}</p>
                    </div>
                    <StatusBadge value={task.status} label={t(`taskStatus.${task.status}`)} />
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {(task.assignees || []).length === 0 ? t('calendar.unassigned') : task.assignees.map((person) => person.name).join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">{t('calendar.dayStatus')}</h3>
            {day.isLoading ? <Skeleton className="mt-4 h-24" /> : null}
            {!day.isLoading && !day.isError && (day.data?.employees || []).length === 0 ? <p className="mt-3 text-sm text-muted">{t('employees.emptyTitle')}</p> : null}
            <ul className="mt-3 max-h-80 space-y-2 overflow-auto">
              {(day.data?.employees || []).map((person) => (
                <li key={person.id} className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{person.name}</p>
                    <p className="truncate text-xs text-muted">{person.employeeCode} · {person.jobTitle}</p>
                    <p className="truncate text-xs text-muted">
                      {person.attendanceStatus
                        ? `${person.site ? `${person.site.projectCode} · ${person.site.title}` : '—'}${person.checkInAt ? ` · ${formatTime(person.checkInAt, language)}` : ''}`
                        : t('calendar.notRecorded')}
                    </p>
                  </div>
                  <StatusBadge
                    value={person.attendanceStatus || 'none'}
                    label={person.attendanceStatus === 'checked_in' ? t('attendance.statusCheckedIn') : person.attendanceStatus === 'checked_out' ? t('attendance.statusCheckedOut') : t('attendance.statusNone')}
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
