import { PERMISSIONS, formatPersonName, hasPermission } from '@omar/shared';
import { useState } from 'react';
import { ResourcePage } from '../components/shared/ResourcePage';
import { Badge } from '../components/ui/Badge';
import { useI18n } from '../context/I18nContext';
import { TeamForm } from '../features/teams/TeamForm';
import { useAuth } from '../hooks/useAuth';
import { teamsApi } from '../services/resources';

export function TeamsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [editing, setEditing] = useState(null);
  const canManage = hasPermission(user?.role, PERMISSIONS.MANAGE_TEAMS);
  return (
    <>
      <ResourcePage
        title={t('teams.title')}
        subtitle={t('teams.subtitle')}
        queryKey="teams"
        fetcher={teamsApi.list}
        emptyTitle={t('teams.emptyTitle')}
        emptyDescription={t('teams.emptyDescription')}
        createLabel={t('teams.create')}
        canCreate={canManage}
        renderCreate={(props) => <TeamForm {...props} />}
        columns={[
          { key: 'name', header: t('teams.name'), render: (row) => row.name },
          { key: 'leader', header: t('teams.leader'), render: (row) => formatPersonName(row.leader) || '—' },
          { key: 'members', header: t('teams.members'), render: (row) => (row.members || []).map((member) => formatPersonName(member)).filter(Boolean).join(', ') || '—' },
          { key: 'active', header: t('common.status'), render: (row) => <Badge tone={row.isActive ? 'success' : 'neutral'}>{row.isActive ? t('teams.active') : t('teams.inactive')}</Badge> },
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
        ]}
      />
      <TeamForm open={Boolean(editing)} team={editing} onClose={() => setEditing(null)} />
    </>
  );
}
