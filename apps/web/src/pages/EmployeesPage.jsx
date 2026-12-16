import { PERMISSIONS, ROLES, formatPersonName, hasPermission, resolveErrorMessage, summarizeTracking } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Avatar } from '../components/shared/Avatar';
import { ResourcePage } from '../components/shared/ResourcePage';
import { StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { EmployeeForm } from '../features/employees/EmployeeForm';
import { PasswordForm } from '../features/employees/PasswordForm';
import { RoleForm } from '../features/employees/RoleForm';
import { TrackingMap } from '../features/tracking/map/provider';
import { useAuth } from '../hooks/useAuth';
import { formatDate, formatTime, localDate } from '../lib/format';
import { employeesApi, trackingApi } from '../services/resources';

const STATUS_LABEL = {
  TRACKING_ACTIVE: 'tracking.liveNow',
  TRACKING_INACTIVE: 'tracking.sharingOff',
  LOCATION_PERMISSION_DENIED: 'tracking.permissionMissing',
  LOCATION_UNAVAILABLE: 'tracking.unavailable',
  LOCATION_STALE: 'tracking.metricsStale',
  CHECKED_OUT: 'tracking.metricsCheckedOut',
};

function siteLabel(person) {
  if (!person?.checkInSite) return '—';
  return `${person.checkInSite.projectCode} · ${person.checkInSite.title}`;
}

export function EmployeesPage() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const date = localDate();
  const canTrack = hasPermission(user?.role, PERMISSIONS.VIEW_LIVE_TRACKING);
  const canManage = hasPermission(user?.role, PERMISSIONS.MANAGE_EMPLOYEES);
  const canAssignRoles = user?.role === ROLES.OWNER;
  const [roleTarget, setRoleTarget] = useState(null);
  const [editing, setEditing] = useState(null);
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const tracking = useQuery({
    queryKey: ['tracking', 'live', date],
    queryFn: () => trackingApi.live(date),
    enabled: canTrack,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const board = useMemo(
    () => (tracking.data ? summarizeTracking(tracking.data.employees, now, tracking.data.policy?.staleMs) : null),
    [tracking.data, now],
  );
  const byId = useMemo(
    () => new Map((board?.employees || []).map((person) => [person.id, person])),
    [board],
  );

  function presence(row) {
    return byId.get(row.id) || null;
  }

  function manageable(row) {
    if (!canManage) return false;
    if (row.role === ROLES.OWNER && user?.role !== ROLES.OWNER) return false;
    return true;
  }

  const remove = useMutation({
    mutationFn: (id) => employeesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      notify(t('employees.deleted'), 'success');
      setDeleteTarget(null);
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <div className="space-y-6">
      <RoleForm open={Boolean(roleTarget)} employee={roleTarget} onClose={() => setRoleTarget(null)} />
      <EmployeeForm open={Boolean(editing)} employee={editing} onClose={() => setEditing(null)} />
      <PasswordForm open={Boolean(passwordTarget)} employee={passwordTarget} onClose={() => setPasswordTarget(null)} />
      <Dialog
        open={Boolean(deleteTarget)}
        title={t('employees.deleteTitle')}
        description={deleteTarget ? `${formatPersonName(deleteTarget)}. ${t('employees.deleteBody')}` : t('employees.deleteBody')}
        onClose={() => setDeleteTarget(null)}
        footer={(
          <>
            <Button tone="secondary" onClick={() => setDeleteTarget(null)}>{t('common.cancel')}</Button>
            <Button tone="danger" busy={remove.isPending} onClick={() => remove.mutate(deleteTarget.id)}>{t('employees.remove')}</Button>
          </>
        )}
      />
      {canTrack ? (
        <section className="rounded-2xl bg-white p-5 shadow-card">
          <h2 className="text-base font-semibold text-ink">{t('employees.presence')}</h2>
          <p className="mt-1 text-sm text-muted">{t('employees.presenceHelp')}</p>
          <div className="mt-4 grid gap-4 xl:grid-cols-5">
            <div className="relative z-0 h-80 overflow-hidden rounded-2xl xl:col-span-3">
              <TrackingMap
                employees={board?.employees || []}
                selectedId={null}
                onSelect={() => {}}
                frameToken={board?.employees?.length || 0}
                statusLabel={(status) => t(STATUS_LABEL[status] || 'tracking.unavailable')}
                liveLabel={t('tracking.liveNow')}
                staleLabel={t('tracking.notLive')}
              />
            </div>
            <ul className="max-h-80 space-y-2 overflow-auto xl:col-span-2">
              {tracking.isLoading ? null : (board?.employees || []).length === 0 ? <li className="text-sm text-muted">{t('employees.emptyTitle')}</li> : (board?.employees || []).map((person) => (
                <li key={person.id} className="rounded-xl bg-canvas px-3 py-2">
                  <p className="text-sm font-semibold text-ink">{person.name}</p>
                  <p className="text-xs text-muted">{person.attendanceStatus === 'checked_in' ? t('attendance.statusCheckedIn') : person.attendanceStatus === 'checked_out' ? t('attendance.statusCheckedOut') : t('attendance.statusNone')}</p>
                  <p className="text-xs text-muted">{t('attendance.site')}: {siteLabel(person)}</p>
                  <p className="text-xs text-muted">{t(STATUS_LABEL[person.displayedStatus] || 'tracking.unavailable')} · {formatTime(person.lastLocation?.recordedAt, language)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <ResourcePage
        title={t('employees.title')}
        subtitle={t('employees.subtitle')}
        queryKey="employees"
        fetcher={employeesApi.list}
        emptyTitle={t('employees.emptyTitle')}
        emptyDescription={t('employees.emptyDescription')}
        createLabel={t('employees.create')}
        canCreate={hasPermission(user?.role, PERMISSIONS.MANAGE_EMPLOYEES)}
        renderCreate={(props) => <EmployeeForm {...props} />}
        dialogClassName="max-w-3xl"
        renderDetails={(row) => {
          const person = presence(row);
          return (
            <div className="space-y-3">
              <div className="relative z-0 h-64 overflow-hidden rounded-2xl">
                <TrackingMap
                  employees={person ? [person] : []}
                  selectedId={person?.id || null}
                  onSelect={() => {}}
                  frameToken={person?.lastLocation ? 1 : 0}
                  statusLabel={(status) => t(STATUS_LABEL[status] || 'tracking.unavailable')}
                  liveLabel={t('tracking.liveNow')}
                  staleLabel={t('tracking.notLive')}
                />
              </div>
              {!person?.lastLocation ? <p className="text-sm text-muted">{t('tracking.unavailable')}</p> : null}
            </div>
          );
        }}
        columns={[
          { key: 'code', header: t('employees.code'), render: (row) => row.employeeCode },
          { key: 'name', header: t('common.name'), render: (row) => (
            <span className="flex items-center gap-2">
              <Avatar name={formatPersonName(row)} image={row.profileImage} className="h-8 w-8 text-xs" />
              {formatPersonName(row)}
            </span>
          ) },
          { key: 'role', header: t('employees.role'), render: (row) => (row.role ? t(`roles.${row.role}`) : '—') },
          ...(canAssignRoles ? [{
            key: 'roleEdit',
            header: t('employees.changeRole'),
            details: false,
            render: (row) => (row.id === user?.employee?.id ? '—' : (
              <button
                type="button"
                className="rounded-lg bg-canvas px-2 py-1 text-xs font-semibold text-electric"
                onClick={(event) => {
                  event.stopPropagation();
                  setRoleTarget(row);
                }}
              >
                {t('common.edit')}
              </button>
            )),
          }] : []),
          { key: 'job', header: t('employees.jobTitle'), render: (row) => row.jobTitle },
          { key: 'team', header: t('employees.team'), render: (row) => row.team?.name || '—' },
          { key: 'site', header: t('attendance.site'), render: (row) => siteLabel(presence(row)) },
          { key: 'location', header: t('employees.presence'), render: (row) => t(STATUS_LABEL[presence(row)?.displayedStatus] || 'tracking.unavailable') },
          { key: 'status', header: t('common.status'), render: (row) => <StatusBadge value={row.employmentStatus} label={t(`employmentStatus.${row.employmentStatus}`)} /> },
          ...(canManage ? [{
            key: 'manage',
            header: t('common.edit'),
            details: false,
            render: (row) => manageable(row) ? (
              <span className="flex flex-wrap gap-2">
                <button type="button" className="rounded-lg bg-canvas px-2 py-1 text-xs font-semibold text-electric" onClick={(event) => { event.stopPropagation(); setEditing(row); }}>{t('common.edit')}</button>
                <button type="button" className="rounded-lg bg-canvas px-2 py-1 text-xs font-semibold text-electric" onClick={(event) => { event.stopPropagation(); setPasswordTarget(row); }}>{t('employees.changePassword')}</button>
                {row.id === user?.employee?.id ? null : (
                  <button type="button" className="rounded-lg bg-canvas px-2 py-1 text-xs font-semibold text-danger" onClick={(event) => { event.stopPropagation(); setDeleteTarget(row); }}>{t('employees.remove')}</button>
                )}
              </span>
            ) : '—',
          }] : []),
          { key: 'phone', header: t('common.phone'), render: (row) => row.phone },
          { key: 'hire', header: t('employees.hireDate'), render: (row) => formatDate(row.hireDate, language) },
        ]}
      />
    </div>
  );
}
