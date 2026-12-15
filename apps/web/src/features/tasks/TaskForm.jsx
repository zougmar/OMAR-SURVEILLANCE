import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES, createTaskSchema, formatPersonName, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { localDate } from '../../lib/format';
import { employeesApi, projectsApi, tasksApi } from '../../services/resources';

const formSchema = createTaskSchema.extend({
  dueDate: z.union([z.literal(''), z.coerce.date()]).optional().nullable(),
});

function dueInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return localDate(date);
}

export function TaskForm({ open, onClose, task = null }) {
  const { t } = useI18n();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const projects = useQuery({
    queryKey: ['projects', 'options'],
    queryFn: () => projectsApi.list({ limit: 100 }),
    enabled: open,
  });
  const employees = useQuery({
    queryKey: ['employees', 'task-options'],
    queryFn: () => employeesApi.list({ limit: 100 }),
    enabled: open,
  });
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      projectId: '',
      assignedEmployeeIds: [],
      priority: TASK_PRIORITIES.MEDIUM,
      status: TASK_STATUSES.TODO,
      dueDate: '',
    },
  });
  const assignedEmployeeIds = form.watch('assignedEmployeeIds') || [];
  const people = employees.data?.items || [];

  useEffect(() => {
    if (!open) return;
    form.reset({
      title: task?.title || '',
      description: task?.description || '',
      projectId: task?.project?.id || '',
      assignedEmployeeIds: (task?.assignedEmployees || []).map((person) => person.id).filter(Boolean),
      priority: task?.priority || TASK_PRIORITIES.MEDIUM,
      status: task?.status || TASK_STATUSES.TODO,
      dueDate: dueInput(task?.dueDate),
    });
  }, [open, task, form]);

  const mutation = useMutation({
    mutationFn: (body) => (task ? tasksApi.update(task.id, body) : tasksApi.create(body)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      notify(t(task ? 'tasks.updated' : 'tasks.created'), 'success');
      form.reset();
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  function toggleAssignee(id) {
    const current = form.getValues('assignedEmployeeIds') || [];
    form.setValue(
      'assignedEmployeeIds',
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
      { shouldDirty: true },
    );
  }

  return (
    <Dialog
      open={open}
      title={task ? t('tasks.edit') : t('tasks.create')}
      onClose={onClose}
      width="max-w-xl"
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            busy={mutation.isPending}
            onClick={form.handleSubmit((values) => mutation.mutate({
              title: values.title,
              description: values.description || '',
              projectId: values.projectId,
              assignedEmployeeIds: values.assignedEmployeeIds || [],
              priority: values.priority,
              status: values.status,
              dueDate: values.dueDate || null,
            }))}
          >
            {task ? t('common.save') : t('common.create')}
          </Button>
        </>
      )}
    >
      <div className="grid gap-4">
        <Field label={t('common.name')} error={form.formState.errors.title}><TextInput {...form.register('title')} /></Field>
        <Field label={t('tasks.project')} error={form.formState.errors.projectId}>
          <SelectInput {...form.register('projectId')}>
            <option value="">{t('tasks.project')}</option>
            {(projects.data?.items || []).map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('tasks.priority')}>
          <SelectInput {...form.register('priority')}>
            {Object.values(TASK_PRIORITIES).map((priority) => <option key={priority} value={priority}>{t(`priority.${priority}`)}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('common.status')}>
          <SelectInput {...form.register('status')}>
            {Object.values(TASK_STATUSES).map((status) => <option key={status} value={status}>{t(`taskStatus.${status}`)}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('tasks.dueDate')} error={form.formState.errors.dueDate}><TextInput type="date" {...form.register('dueDate')} /></Field>
        <Field label={t('common.description')} error={form.formState.errors.description}><TextArea {...form.register('description')} /></Field>
        <div>
          <p className="text-sm font-medium text-ink">{t('tasks.assignees')}</p>
          {employees.isLoading ? <p className="mt-2 text-sm text-muted">{t('common.loading')}</p> : people.length === 0 ? <p className="mt-2 text-sm text-muted">{t('employees.emptyTitle')}</p> : (
            <div className="mt-2 max-h-48 space-y-2 overflow-auto rounded-xl border border-slate-200 p-3">
              {people.map((person) => (
                <label key={person.id} className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={assignedEmployeeIds.includes(person.id)} onChange={() => toggleAssignee(person.id)} />
                  <span>{formatPersonName(person)}{person.jobTitle ? ` · ${person.jobTitle}` : ''}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
