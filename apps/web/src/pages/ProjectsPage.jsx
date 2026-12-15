import { PERMISSIONS, formatPersonName, hasPermission } from '@omar/shared';
import { useState } from 'react';
import { ResourcePage } from '../components/shared/ResourcePage';
import { StatusBadge } from '../components/ui/Badge';
import { useI18n } from '../context/I18nContext';
import { ProjectForm } from '../features/projects/ProjectForm';
import { ProjectQrButton } from '../features/projects/ProjectQrButton';
import { useAuth } from '../hooks/useAuth';
import { projectsApi } from '../services/resources';

export function ProjectsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [editing, setEditing] = useState(null);
  const canManage = hasPermission(user?.role, PERMISSIONS.MANAGE_PROJECTS);
  return (
    <>
    <ResourcePage
      title={t('projects.title')}
      subtitle={t('projects.subtitle')}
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
        { key: 'status', header: t('common.status'), render: (row) => <StatusBadge value={row.status} label={t(`projectStatus.${row.status}`)} /> },
        { key: 'progress', header: t('projects.progress'), render: (row) => t('dashboard.progressLabel', { value: row.progress ?? 0 }) },
        { key: 'team', header: t('projects.team'), render: (row) => row.assignedTeam?.name || '—' },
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
        ...(hasPermission(user?.role, PERMISSIONS.MANAGE_PROJECTS) || hasPermission(user?.role, PERMISSIONS.MANAGE_ASSIGNED_PROJECTS)
          ? [{ key: 'qr', header: t('projects.qr'), render: (row) => <ProjectQrButton project={row} /> }]
          : []),
      ]}
    />
    <ProjectForm open={Boolean(editing)} project={editing} onClose={() => setEditing(null)} />
    </>
  );
}
