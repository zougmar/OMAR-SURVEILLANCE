import { PERMISSIONS, PROJECT_STATUSES, formatPersonName, hasAnyPermission, hasPermission, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ResourcePage } from '../components/shared/ResourcePage';
import { StatusBadge } from '../components/ui/Badge';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { DiscussionButton } from '../features/discussion/DiscussionButton';
import { PhotoButton } from '../features/media/PhotoButton';
import { ProjectForm } from '../features/projects/ProjectForm';
import { ProjectQrButton } from '../features/projects/ProjectQrButton';
import { useAuth } from '../hooks/useAuth';
import { projectsApi } from '../services/resources';

export function ProjectsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const canManage = hasPermission(user?.role, PERMISSIONS.MANAGE_PROJECTS);
  const canUpdateStatus = hasAnyPermission(user?.role, [PERMISSIONS.SUBMIT_WORK_UPDATES, PERMISSIONS.MANAGE_PROJECTS, PERMISSIONS.MANAGE_ASSIGNED_PROJECTS]);
  const statusUpdate = useMutation({
    mutationFn: ({ id, status }) => projectsApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify(t('projects.statusUpdated'), 'success');
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });
  return (
    <>
    <ResourcePage
      title={t('projects.title')}
      subtitle={canManage ? t('projects.subtitle') : t('projects.assignedSubtitle')}
      queryKey="projects"
      fetcher={projectsApi.list}
      emptyTitle={t('projects.emptyTitle')}
      emptyDescription={t('projects.emptyDescription')}
      createLabel={t('projects.create')}
      canCreate={hasPermission(user?.role, PERMISSIONS.MANAGE_PROJECTS)}
      renderCreate={(props) => <ProjectForm {...props} />}
      columns={[
        { key: 'code', header: t('projects.code'), render: (row) => row.projectCode },
        { key: 'title', header: t('common.name'), render: (row) => row.title },
        { key: 'service', header: t('projects.serviceType'), render: (row) => t(`serviceType.${row.serviceType}`) },
        {
          key: 'status',
          header: t('common.status'),
          render: (row) => canUpdateStatus ? (
            <select
              className="w-full max-w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs sm:w-auto"
              value={row.status}
              aria-label={t('common.status')}
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => statusUpdate.mutate({ id: row.id, status: event.target.value })}
            >
              {Object.values(PROJECT_STATUSES).map((status) => <option key={status} value={status}>{t(`projectStatus.${status}`)}</option>)}
            </select>
          ) : <StatusBadge value={row.status} label={t(`projectStatus.${row.status}`)} />,
        },
        { key: 'progress', header: t('projects.progress'), render: (row) => t('dashboard.progressLabel', { value: row.progress ?? 0 }) },
        { key: 'team', header: t('projects.team'), render: (row) => row.assignedTeam?.name || '—' },
        { key: 'leader', header: t('projects.teamLeader'), render: (row) => formatPersonName(row.assignedTeam?.leader) || '—' },
        { key: 'manager', header: t('projects.manager'), render: (row) => formatPersonName(row.manager) || '—' },
        ...(canManage ? [{
          key: 'edit',
          header: t('common.edit'),
          details: false,
          render: (row) => (
            <button
              type="button"
              className="rounded-lg bg-canvas px-2 py-1 text-xs font-semibold text-electric"
              onClick={(event) => {
                event.stopPropagation();
                setEditing(row);
              }}
            >
              {t('common.edit')}
            </button>
          ),
        }] : []),
        {
          key: 'qr',
          header: t('projects.qr'),
          details: false,
          render: (row) => (
            <div className="flex flex-wrap gap-2">
              <ProjectQrButton project={row} />
              <DiscussionButton projectId={row.id} title={row.title} />
              <PhotoButton projectId={row.id} />
            </div>
          ),
        },
      ]}
    />
    <ProjectForm open={Boolean(editing)} project={editing} onClose={() => setEditing(null)} />
    </>
  );
}
