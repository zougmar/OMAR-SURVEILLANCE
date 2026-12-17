import { PERMISSIONS, TASK_STATUSES, formatPersonName, hasAnyPermission, hasPermission, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ResourcePage } from '../components/shared/ResourcePage';
import { StatusBadge } from '../components/ui/Badge';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { DiscussionButton } from '../features/discussion/DiscussionButton';
import { PhotoButton } from '../features/media/PhotoButton';
import { TaskForm } from '../features/tasks/TaskForm';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../lib/format';
import { tasksApi } from '../services/resources';

export function TasksPage() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const canAssign = hasPermission(user?.role, PERMISSIONS.ASSIGN_TASKS);
  const canUpdate = hasAnyPermission(user?.role, [PERMISSIONS.VALIDATE_TASKS, PERMISSIONS.SUBMIT_WORK_UPDATES, PERMISSIONS.MANAGE_PROJECTS, PERMISSIONS.ASSIGN_TASKS]);
  const update = useMutation({
    mutationFn: ({ id, status }) => tasksApi.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      notify(t('tasks.statusUpdated'), 'success');
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <>
      <ResourcePage
      title={t('tasks.title')}
      subtitle={canAssign ? t('tasks.subtitle') : t('tasks.assignedSubtitle')}
      queryKey="tasks"
      fetcher={tasksApi.list}
      emptyTitle={t('tasks.emptyTitle')}
      emptyDescription={t('tasks.emptyDescription')}
      createLabel={t('tasks.create')}
      canCreate={canAssign}
      renderCreate={(props) => <TaskForm {...props} />}
        columns={[
        { key: 'title', header: t('common.name'), render: (row) => row.title },
        { key: 'project', header: t('tasks.project'), render: (row) => row.project?.title || '—' },
        { key: 'priority', header: t('tasks.priority'), render: (row) => <StatusBadge value={row.priority} label={t(`priority.${row.priority}`)} /> },
        {
          key: 'status',
          header: t('common.status'),
          render: (row) => canUpdate ? (
            <select
              className="w-full max-w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs sm:w-auto"
              value={row.status}
              aria-label={t('common.status')}
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => update.mutate({ id: row.id, status: event.target.value })}
            >
              {Object.values(TASK_STATUSES).map((status) => <option key={status} value={status}>{t(`taskStatus.${status}`)}</option>)}
            </select>
          ) : <StatusBadge value={row.status} label={t(`taskStatus.${row.status}`)} />,
        },
        { key: 'due', header: t('tasks.dueDate'), render: (row) => formatDate(row.dueDate, language) },
        { key: 'assignees', header: t('tasks.assignees'), render: (row) => (row.assignedEmployees || []).map(formatPersonName).filter(Boolean).join(', ') || '—' },
        {
          key: 'discussion',
          header: t('discussion.open'),
          details: false,
          render: (row) => (
            <div className="flex flex-wrap gap-2">
              <DiscussionButton taskId={row.id} title={row.title} />
              <PhotoButton taskId={row.id} />
            </div>
          ),
        },
        ...(canAssign ? [{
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
    <TaskForm open={Boolean(editing)} task={editing} onClose={() => setEditing(null)} />
    </>
  );
}
