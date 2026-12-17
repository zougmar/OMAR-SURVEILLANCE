import { PERMISSIONS, hasPermission, summarizeTracking } from '@omar/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPinned } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../context/I18nContext';
import { useSocket } from '../context/SocketContext';
import { TrackingMap } from '../features/tracking/map/provider';
import { formatTime, localDate } from '../lib/format';
import { trackingApi } from '../services/resources';

const STATUS_LABEL = {
  TRACKING_ACTIVE: 'tracking.liveNow',
  TRACKING_INACTIVE: 'tracking.sharingOff',
  LOCATION_PERMISSION_DENIED: 'tracking.permissionMissing',
  LOCATION_UNAVAILABLE: 'tracking.unavailable',
  LOCATION_STALE: 'tracking.metricsStale',
  CHECKED_OUT: 'tracking.metricsCheckedOut',
};

function initials(name) {
  return String(name || '?').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function applyLocation(current, payload) {
  if (!current?.employees) return current;
  const employees = current.employees.map((employee) => {
    if (employee.id !== payload.employeeId) return employee;
    const hasPoint = Number.isFinite(payload.latitude) && Number.isFinite(payload.longitude);
    return {
      ...employee,
      attendanceStatus: payload.attendanceStatus || employee.attendanceStatus,
      trackingStatus: payload.trackingStatus || employee.trackingStatus,
      locationSharingActive: payload.locationSharingActive ?? employee.locationSharingActive,
      lastLocation: hasPoint ? {
        latitude: payload.latitude,
        longitude: payload.longitude,
        accuracy: payload.accuracy ?? null,
        recordedAt: payload.recordedAt,
      } : employee.lastLocation,
    };
  });
  return { ...current, employees };
}

export function LiveTrackingPage() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { subscribe } = useSocket();
  const date = localDate();
  const [search, setSearch] = useState('');
  const [team, setTeam] = useState('');
  const [project, setProject] = useState('');
  const [attendance, setAttendance] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [frameToken, setFrameToken] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const allowed = hasPermission(user?.role, PERMISSIONS.VIEW_LIVE_TRACKING);

  const board = useQuery({
    queryKey: ['tracking', 'live', date],
    queryFn: () => trackingApi.live(date),
    enabled: allowed,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!subscribe) return undefined;
    const onUpdate = (payload) => {
      queryClient.setQueryData(['tracking', 'live', date], (current) => applyLocation(current, payload || {}));
    };
    const offLocation = subscribe('employee:location:update', onUpdate);
    const offStarted = subscribe('employee:tracking:started', onUpdate);
    const offStopped = subscribe('employee:tracking:stopped', onUpdate);
    const offAttendance = subscribe('employee:attendance:updated', onUpdate);
    return () => {
      offLocation();
      offStarted();
      offStopped();
      offAttendance();
    };
  }, [subscribe, queryClient, date]);

  const view = useMemo(
    () => summarizeTracking(board.data?.employees || [], now, board.data?.policy?.staleMs),
    [board.data, now],
  );
  const teams = [...new Set(view.employees.map((employee) => employee.team?.name).filter(Boolean))];
  const projects = [...new Set(view.employees.map((employee) => employee.project?.title).filter(Boolean))];
  const filtered = view.employees.filter((employee) => {
    const haystack = `${employee.name} ${employee.employeeCode}`.toLowerCase();
    if (search && !haystack.includes(search.trim().toLowerCase())) return false;
    if (team && employee.team?.name !== team) return false;
    if (project && employee.project?.title !== project) return false;
    if (attendance === 'none' && employee.attendanceStatus) return false;
    if (attendance && attendance !== 'none' && employee.attendanceStatus !== attendance) return false;
    return true;
  });
  const selected = view.employees.find((employee) => employee.id === selectedId) || null;
  const history = useQuery({
    queryKey: ['tracking', 'history', selectedId],
    queryFn: () => trackingApi.history(selectedId),
    enabled: Boolean(selectedId && allowed),
  });

  useEffect(() => {
    document.title = `${t('tracking.title')} · OMAR SURVEILLANCE`;
  }, [t]);

  if (!allowed) {
    return <EmptyState title={t('common.errorTitle')} description={t('tracking.sharingOff')} />;
  }
  if (board.isLoading) return <Skeleton className="h-[70vh]" />;
  if (board.isError) {
    return <ErrorState title={t('common.errorTitle')} description={t('common.unexpectedError')} onRetry={() => board.refetch()} retryLabel={t('common.retry')} />;
  }

  const metrics = [
    [t('tracking.metricsCheckedIn'), view.summary.checkedIn],
    [t('tracking.metricsActive'), view.summary.trackingActive],
    [t('tracking.metricsUnavailable'), view.summary.gpsUnavailable],
    [t('tracking.metricsCheckedOut'), view.summary.checkedOut],
    [t('tracking.metricsStale'), view.summary.stale],
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink sm:text-2xl">{t('tracking.title')}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{t('tracking.subtitle')}</p>
        </div>
        <button type="button" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white sm:w-auto" onClick={() => setFrameToken((value) => value + 1)}>
          <MapPinned size={16} />
          {t('tracking.centerAll')}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map(([label, value]) => (
          <article key={label} className="rounded-2xl bg-white px-4 py-3 shadow-card">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
          </article>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_320px]">
        <aside className="rounded-2xl bg-white p-4 shadow-card">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('tracking.search')} className="w-full rounded-xl border border-slate-200 bg-canvas px-3 py-2 text-sm" />
          <label className="mt-3 block text-xs text-muted">{t('tracking.team')}
            <select value={team} onChange={(event) => setTeam(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-canvas px-3 py-2 text-sm text-ink">
              <option value="">{t('tracking.all')}</option>
              {teams.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="mt-3 block text-xs text-muted">{t('tracking.project')}
            <select value={project} onChange={(event) => setProject(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-canvas px-3 py-2 text-sm text-ink">
              <option value="">{t('tracking.all')}</option>
              {projects.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="mt-3 block text-xs text-muted">{t('tracking.attendance')}
            <select value={attendance} onChange={(event) => setAttendance(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-canvas px-3 py-2 text-sm text-ink">
              <option value="">{t('tracking.all')}</option>
              <option value="checked_in">{t('attendance.statusCheckedIn')}</option>
              <option value="checked_out">{t('attendance.statusCheckedOut')}</option>
              <option value="none">{t('tracking.none')}</option>
            </select>
          </label>
          <ul className="mt-4 max-h-72 space-y-2 overflow-auto xl:max-h-[640px]">
            {filtered.length === 0 ? <li className="text-sm text-muted">{t('tracking.noEmployees')}</li> : filtered.map((employee) => (
              <li key={employee.id}>
                <button type="button" onClick={() => setSelectedId(employee.id)} className={`flex w-full items-start gap-3 rounded-xl px-2 py-2 text-start ${employee.id === selectedId ? 'bg-canvas' : 'hover:bg-canvas'}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-xs font-semibold text-white">{initials(employee.name)}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{employee.name}</span>
                    <span className="block truncate text-xs text-muted">{employee.team?.name || '—'} · {employee.project?.title || '—'}</span>
                    <span className="block text-xs text-muted">{t(STATUS_LABEL[employee.displayedStatus] || 'tracking.unavailable')} · {formatTime(employee.lastLocation?.recordedAt, language)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <div className="relative z-0 h-[min(24rem,70dvh)] overflow-hidden rounded-2xl shadow-card xl:h-[calc(100vh-14rem)]">
          <TrackingMap
            employees={filtered}
            selectedId={selectedId}
            onSelect={setSelectedId}
            frameToken={frameToken}
            statusLabel={(status) => t(STATUS_LABEL[status] || 'tracking.unavailable')}
            liveLabel={t('tracking.liveNow')}
            staleLabel={t('tracking.notLive')}
          />
        </div>
        <aside className="rounded-2xl bg-white p-4 shadow-card">
          {!selected ? <p className="text-sm text-muted">{t('tracking.selectEmployee')}</p> : (
            <div className="space-y-3 text-sm">
              <h2 className="text-lg font-semibold text-ink">{selected.name}</h2>
              <p className="text-muted">{t(STATUS_LABEL[selected.displayedStatus] || 'tracking.unavailable')}</p>
              <p>{selected.live ? t('tracking.liveNow') : selected.lastLocation ? t('tracking.notLive') : t('tracking.unavailable')}</p>
              <dl className="space-y-2">
                <div><dt className="text-xs text-muted">{t('tracking.employeeCode')}</dt><dd>{selected.employeeCode}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.phone')}</dt><dd>{selected.phoneVisible && selected.phone ? selected.phone : t('tracking.phoneHidden')}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.team')}</dt><dd>{selected.team?.name || '—'}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.teamLeader')}</dt><dd>{selected.team?.leader || '—'}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.project')}</dt><dd>{selected.project ? `${selected.project.projectCode} · ${selected.project.title}` : '—'}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.attendance')}</dt><dd>{selected.attendanceStatus ? t(selected.attendanceStatus === 'checked_in' ? 'attendance.statusCheckedIn' : 'attendance.statusCheckedOut') : t('tracking.none')}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.checkInAt')}</dt><dd>{formatTime(selected.checkInAt, language)}</dd></div>
                <div><dt className="text-xs text-muted">{t('attendance.site')}</dt><dd>{selected.checkInSite ? `${selected.checkInSite.projectCode} · ${selected.checkInSite.title}` : '—'}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.lastUpdate')}</dt><dd>{formatTime(selected.lastLocation?.recordedAt, language)}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.accuracy')}</dt><dd>{selected.lastLocation?.accuracy == null ? '—' : t('tracking.meters', { value: Math.round(selected.lastLocation.accuracy) })}</dd></div>
                <div><dt className="text-xs text-muted">{t('tracking.coordinates')}</dt><dd>{selected.lastLocation ? `${selected.lastLocation.latitude.toFixed(5)}, ${selected.lastLocation.longitude.toFixed(5)}` : t('tracking.unavailable')}</dd></div>
              </dl>
              {hasPermission(user?.role, PERMISSIONS.VIEW_EMPLOYEE_DIRECTORY) || hasPermission(user?.role, PERMISSIONS.MANAGE_EMPLOYEES) ? (
                <Link className="inline-block text-electric" to="/employees">{t('nav.employees')}</Link>
              ) : null}
              <h3 className="pt-2 font-semibold text-ink">{t('tracking.history')}</h3>
              {(history.data?.items || []).length === 0 ? <p className="text-muted">{t('tracking.noHistory')}</p> : (
                <ul className="max-h-48 space-y-2 overflow-auto">
                  {history.data.items.map((item) => (
                    <li key={item.id} className="text-xs text-muted">{formatTime(item.recordedAt, language)} · {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
