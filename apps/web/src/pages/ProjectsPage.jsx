import { PERMISSIONS, hasPermission } from '@omar/shared';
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
  return (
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
        ...(hasPermission(user?.role, PERMISSIONS.MANAGE_PROJECTS) || hasPermission(user?.role, PERMISSIONS.MANAGE_ASSIGNED_PROJECTS)
          ? [{ key: 'qr', header: t('projects.qr'), render: (row) => <ProjectQrButton project={row} /> }]
          : []),
      ]}
    />
  );
}
