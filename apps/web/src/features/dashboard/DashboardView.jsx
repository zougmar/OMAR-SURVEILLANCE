import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PERMISSIONS, PROJECT_STATUSES, TASK_STATUSES, formatPersonName, hasPermission, resolveErrorMessage } from '@omar/shared';
import { BadgeCheck, FolderKanban, ListTodo, UserCheck, UserX, Users } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../context/I18nContext';
import { formatDate, formatTime, localDate } from '../../lib/format';
import { DiscussionButton } from '../discussion/DiscussionButton';
import { PhotoButton } from '../media/PhotoButton';
import { NotificationFeed } from '../notifications/NotificationFeed';
import { ShiftPresence } from '../attendance/ShiftPresence';
import { ProjectQrButton } from '../projects/ProjectQrButton';
import { dashboardApi, projectsApi, tasksApi, trackingApi } from '../../services/resources';

function formatDay(value, language) {
  const [year, month, day] = String(value || '').split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(year, month - 1, day));
}

export function DashboardView() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const date = localDate();
  const canTrack = hasPermission(user?.role, PERMISSIONS.VIEW_LIVE_TRACKING);
  const canScanSite = hasPermission(user?.role, PERMISSIONS.CHECK_IN_OUT);
  const seesOwnTasks = !hasPermission(user?.role, PERMISSIONS.ASSIGN_TASKS);
  const tracking = useQuery({
    queryKey: ['tracking', 'live', date],
    queryFn: () => trackingApi.live(date),
    enabled: canTrack,
  });
  const query = useQuery({
    queryKey: ['dashboard', 'overview', user?.id, date],
    queryFn: () => dashboardApi.overview(date),
  });

  useEffect(() => {
    document.title = `${t('dashboard.title')} · OMAR SURVEILLANCE`;
  }, [t]);

  if (query.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-28" />)}
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        title={t('common.errorTitle')}
        description={resolveErrorMessage(query.error, t)}
        onRetry={() => query.refetch()}
        retryLabel={t('common.retry')}
      />
    );
  }

  const data = query.data;
  if (data.scope === 'self') return <EmployeeBoard data={data} />;
  const scopeKey = data.scope === 'company' ? 'common.scopeCompany' : data.scope === 'team' ? 'common.scopeTeam' : 'common.scopeSelf';
  const subtitle = data.scope === 'self' ? t('dashboard.personalSubtitle') : data.scope === 'team' ? t('dashboard.teamSubtitle') : t('dashboard.subtitle');
  const name = formatPersonName(user?.employee);
  const staff = data.employees.total;
  const presentShare = staff > 0 ? Math.round((data.attendanceSummary.present / staff) * 100) : 0;
  const taskMix = [
    ['todo', data.tasks.byStatus?.todo || 0],
    ['in_progress', data.tasks.byStatus?.in_progress || 0],
    ['blocked', data.tasks.byStatus?.blocked || 0],
  ];

  return (
    <section className="space-y-6">
      <div className="overflow-hidden rounded-3xl bg-navy text-white shadow-card">
        <div className="flex flex-col gap-6 p-4 sm:p-6 md:flex-row md:items-end md:justify-between md:p-8">
          <div>
            <p className="text-sm text-blue-100">{formatDay(data.date, language)}</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              {t('common.welcome')}{name ? `, ${name.split(' ')[0]}` : ''}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-300">{subtitle}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-sm">
            <p className="text-slate-300">{user ? t(`roles.${user.role}`) : ''}</p>
            <p className="font-semibold">{t(scopeKey)}</p>
          </div>
        </div>
      </div>

      {data.scope === 'self' && hasPermission(user?.role, PERMISSIONS.CHECK_IN_OUT) ? <ShiftPresence /> : null}

      {canTrack && tracking.data ? (
        <Link to="/dashboard/live-tracking" className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 shadow-card sm:grid-cols-3 xl:grid-cols-5">
          {[
            [t('tracking.metricsCheckedIn'), tracking.data.summary.checkedIn],
            [t('tracking.metricsActive'), tracking.data.summary.trackingActive],
            [t('tracking.metricsUnavailable'), tracking.data.summary.gpsUnavailable],
            [t('tracking.metricsCheckedOut'), tracking.data.summary.checkedOut],
            [t('tracking.metricsStale'), tracking.data.summary.stale],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-muted">{label}</p>
              <p className="text-2xl font-semibold text-ink">{value}</p>
            </div>
          ))}
        </Link>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label={t('dashboard.totalEmployees')} value={data.employees.total} icon={Users} tone="navy" />
        <StatCard label={t('dashboard.present')} value={data.employees.present} hint={t('dashboard.attendanceOf', { present: data.employees.present, total: staff })} icon={UserCheck} tone="success" />
        <StatCard label={t('dashboard.absent')} value={data.employees.absent} hint={formatDay(data.date, language)} icon={UserX} tone="warning" />
        <StatCard label={t('dashboard.activeProjects')} value={data.projects.active} icon={FolderKanban} tone="electric" />
        <StatCard label={t('dashboard.completedProjects')} value={data.projects.completed} icon={BadgeCheck} tone="success" />
        <StatCard label={t('dashboard.pendingTasks')} value={data.tasks.pending} icon={ListTodo} tone="warning" />
      </div>

      {seesOwnTasks ? (
        <article className="rounded-2xl bg-white p-5 shadow-card">
          <h2 className="text-base font-semibold text-ink">{t('tasks.myTasks')}</h2>
          <p className="mt-1 text-sm text-muted">{t('tasks.assignedSubtitle')}</p>
          {(data.assignedTasks || []).length === 0 ? <EmptyState title={t('dashboard.noMyTasks')} /> : (
            <ul className="mt-4 space-y-2">
              {data.assignedTasks.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{task.title}</p>
                    <p className="truncate text-xs text-muted">{task.project ? `${task.project.projectCode} · ${task.project.title}` : '—'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-muted">{formatDate(task.dueDate, language)}</span>
                    <StatusBadge value={task.status} label={t(`taskStatus.${task.status}`)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-5">
        <article className="rounded-2xl bg-white p-5 shadow-card xl:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink">{t('dashboard.projectProgress')}</h2>
            <span className="text-xs text-muted">{data.projectProgress.length}</span>
          </div>
          {data.projectProgress.length === 0 ? <EmptyState title={t('dashboard.noProjects')} /> : (
            <ul className="mt-4 space-y-4">
              {data.projectProgress.map((project) => (
                <li key={project.id}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{project.title}</p>
                      <p className="text-xs text-muted">{project.projectCode}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {canScanSite ? <ProjectQrButton project={project} /> : null}
                      <StatusBadge value={project.status} label={t(`projectStatus.${project.status}`)} />
                    </div>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-electric" style={{ width: `${Math.max(0, Math.min(100, project.progress || 0))}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{t('dashboard.progressLabel', { value: project.progress || 0 })}</p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <div className="space-y-4 xl:col-span-2">
          <article className="rounded-2xl bg-white p-5 shadow-card">
            <h2 className="text-base font-semibold text-ink">{t('dashboard.attendanceSummary')}</h2>
            {staff === 0 ? <EmptyState title={t('dashboard.noAttendance')} /> : (
              <>
                <p className="mt-1 text-sm text-muted">{t('dashboard.attendanceOf', { present: data.attendanceSummary.present, total: staff })}</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-success" style={{ width: `${presentShare}%` }} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-canvas p-3"><dt className="text-muted">{t('dashboard.checkedIn')}</dt><dd className="text-xl font-semibold text-ink">{data.attendanceSummary.checkedIn}</dd></div>
                  <div className="rounded-xl bg-canvas p-3"><dt className="text-muted">{t('dashboard.checkedOut')}</dt><dd className="text-xl font-semibold text-ink">{data.attendanceSummary.checkedOut}</dd></div>
                </dl>
              </>
            )}
            <h3 className="mt-5 text-sm font-semibold text-ink">{t('dashboard.onSite')}</h3>
            {(data.onSite || []).length === 0 ? <p className="mt-2 text-sm text-muted">{t('dashboard.noOnSite')}</p> : (
              <ul className="mt-3 space-y-2">
                {data.onSite.map((person) => (
                  <li key={person.id} className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{person.name}</p>
                      <p className="truncate text-xs text-muted">{person.employeeCode} · {person.jobTitle}</p>
                      <p className="truncate text-xs text-muted">{t('attendance.site')}: {person.checkInSite ? `${person.checkInSite.projectCode} · ${person.checkInSite.title}` : '—'}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted">{formatTime(person.checkInAt, language)}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-2xl bg-white p-5 shadow-card">
            <h2 className="text-base font-semibold text-ink">{t('dashboard.taskMix')}</h2>
            <ul className="mt-4 space-y-3">
              {taskMix.map(([status, count]) => (
                <li key={status} className="flex items-center justify-between text-sm">
                  <span className="text-muted">{t(`taskStatus.${status}`)}</span>
                  <span className="font-semibold text-ink">{count}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>

      {data.scope === 'company' ? <NotificationFeed /> : null}

      <article className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="text-base font-semibold text-ink">{t('dashboard.recentActivity')}</h2>
        {data.recentActivities.length === 0 ? <EmptyState title={t('dashboard.noActivity')} /> : (
          <ul className="mt-4">
            {data.recentActivities.map((activity) => (
              <li key={activity.id} className="flex items-start justify-between gap-4 border-b border-slate-200 py-3 text-sm last:border-0">
                <p className="text-ink">{t(activity.messageKey, activity.params)}</p>
                <time className="shrink-0 text-xs text-muted" dateTime={activity.createdAt}>{formatTime(activity.createdAt, language)}</time>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}

function EmployeeBoard({ data }) {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const name = formatPersonName(user?.employee);
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
  };
  const projectStatus = useMutation({
    mutationFn: ({ id, status }) => projectsApi.updateStatus(id, status),
    onSuccess: () => {
      refresh();
      notify(t('projects.statusUpdated'), 'success');
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });
  const taskStatus = useMutation({
    mutationFn: ({ id, status }) => tasksApi.update(id, { status }),
    onSuccess: () => {
      refresh();
      notify(t('tasks.statusUpdated'), 'success');
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <section className="space-y-6">
      <div className="overflow-hidden rounded-3xl bg-navy text-white shadow-card">
        <div className="p-4 sm:p-6 md:p-8">
          <p className="text-sm text-blue-100">{formatDay(data.date, language)}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            {t('common.welcome')}{name ? `, ${name.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300">{t('dashboard.personalSubtitle')}</p>
        </div>
      </div>

      {hasPermission(user?.role, PERMISSIONS.CHECK_IN_OUT) ? <ShiftPresence /> : null}

      <article className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="text-base font-semibold text-ink">{t('dashboard.projectProgress')}</h2>
        {(data.projectProgress || []).length === 0 ? <EmptyState title={t('dashboard.noProjects')} /> : (
          <ul className="mt-4 space-y-4">
            {data.projectProgress.map((project) => (
              <li key={project.id} className="rounded-xl bg-canvas p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{project.title}</p>
                    <p className="text-xs text-muted">{project.projectCode}</p>
                    <p className="mt-1 text-xs text-ink">{t('projects.manager')}: {formatPersonName(project.manager) || '—'}</p>
                    <p className="text-xs text-ink">{t('projects.teamLeader')}: {formatPersonName(project.teamLeader) || '—'}</p>
                  </div>
                  <select
                    className="w-full max-w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs sm:w-auto"
                    value={project.status}
                    aria-label={t('common.status')}
                    onChange={(event) => projectStatus.mutate({ id: project.id, status: event.target.value })}
                  >
                    {Object.values(PROJECT_STATUSES).map((status) => <option key={status} value={status}>{t(`projectStatus.${status}`)}</option>)}
                  </select>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <ProjectQrButton project={project} />
                  <DiscussionButton projectId={project.id} title={project.title} />
                  <PhotoButton projectId={project.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="text-base font-semibold text-ink">{t('tasks.myTasks')}</h2>
        <p className="mt-1 text-sm text-muted">{t('tasks.assignedSubtitle')}</p>
        {(data.assignedTasks || []).length === 0 ? <EmptyState title={t('dashboard.noMyTasks')} /> : (
          <ul className="mt-4 space-y-3">
            {data.assignedTasks.map((task) => (
              <li key={task.id} className="rounded-xl bg-canvas p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{task.title}</p>
                    <p className="truncate text-xs text-muted">{task.project ? `${task.project.projectCode} · ${task.project.title}` : '—'}</p>
                    <p className="text-xs text-muted">{formatDate(task.dueDate, language)}</p>
                  </div>
                  <select
                    className="w-full max-w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs sm:w-auto"
                    value={task.status}
                    aria-label={t('common.status')}
                    onChange={(event) => taskStatus.mutate({ id: task.id, status: event.target.value })}
                  >
                    {Object.values(TASK_STATUSES).map((status) => <option key={status} value={status}>{t(`taskStatus.${status}`)}</option>)}
                  </select>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <DiscussionButton taskId={task.id} title={task.title} />
                  <PhotoButton taskId={task.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
