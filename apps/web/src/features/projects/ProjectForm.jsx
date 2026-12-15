import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PERMISSIONS, PROJECT_STATUSES, SERVICE_TYPES, createProjectSchema, formatPersonName, hasPermission, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { employeesApi, projectsApi, teamsApi } from '../../services/resources';

export function ProjectForm({ open, onClose, project = null }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const editing = Boolean(project?.id);
  const teams = useQuery({
    queryKey: ['teams', 'options'],
    queryFn: () => teamsApi.list({ limit: 100 }),
    enabled: open && !editing && hasPermission(user?.role, PERMISSIONS.VIEW_TEAMS),
  });
  const people = useQuery({
    queryKey: ['employees', 'project-manager'],
    queryFn: () => employeesApi.list({ limit: 100 }),
    enabled: open,
  });
  const form = useForm({
    resolver: zodResolver(createProjectSchema.extend({
      startDate: z.union([z.literal(''), z.coerce.date()]).optional().nullable(),
      expectedEndDate: z.union([z.literal(''), z.coerce.date()]).optional().nullable(),
      managerId: z.string().regex(/^[a-f\d]{24}$/i, 'required'),
    })),
    defaultValues: {
      title: '',
      description: '',
      clientName: '',
      address: '',
      city: '',
      serviceType: SERVICE_TYPES.CCTV,
      assignedTeamId: null,
      managerId: '',
      startDate: null,
      expectedEndDate: null,
      status: PROJECT_STATUSES.PLANNED,
    },
  });
  const managerId = form.watch('managerId') || '';

  useEffect(() => {
    if (!open) return;
    form.reset({
      title: project?.title || '',
      description: '',
      clientName: '',
      address: '',
      city: '',
      serviceType: project?.serviceType || SERVICE_TYPES.CCTV,
      assignedTeamId: null,
      managerId: project?.manager?.id || '',
      startDate: null,
      expectedEndDate: null,
      status: project?.status || PROJECT_STATUSES.PLANNED,
    });
  }, [open, project, form]);
  const mutation = useMutation({
    mutationFn: (values) => (editing
      ? projectsApi.update(project.id, { managerId: values.managerId })
      : projectsApi.create(values)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      notify(t(editing ? 'projects.updated' : 'projects.created'), 'success');
      form.reset();
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <Dialog
      open={open}
      title={editing ? t('projects.edit') : t('projects.create')}
      onClose={onClose}
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            busy={mutation.isPending}
            onClick={form.handleSubmit((values) => mutation.mutate(editing ? values : {
              ...values,
              assignedTeamId: values.assignedTeamId || null,
              startDate: values.startDate || null,
              expectedEndDate: values.expectedEndDate || null,
            }))}
          >
            {editing ? t('common.save') : t('common.create')}
          </Button>
        </>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label={t('projects.manager')} error={form.formState.errors.managerId}>
            <SelectInput value={managerId} onChange={(event) => form.setValue('managerId', event.target.value, { shouldValidate: true })}>
              <option value="">{t('projects.chooseManager')}</option>
              {(people.data?.items || []).map((person) => (
                <option key={person.id} value={person.id}>{formatPersonName(person)}</option>
              ))}
            </SelectInput>
          </Field>
        </div>
        {editing ? null : (<>
        <Field label={t('common.name')} error={form.formState.errors.title}><TextInput {...form.register('title')} /></Field>
        <Field label={t('projects.client')} error={form.formState.errors.clientName}><TextInput {...form.register('clientName')} /></Field>
        <Field label={t('projects.serviceType')} error={form.formState.errors.serviceType}>
          <SelectInput {...form.register('serviceType')}>
            {Object.values(SERVICE_TYPES).map((type) => <option key={type} value={type}>{t(`serviceType.${type}`)}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('common.status')}>
          <SelectInput {...form.register('status')}>
            {Object.values(PROJECT_STATUSES).map((status) => <option key={status} value={status}>{t(`projectStatus.${status}`)}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('projects.address')}><TextInput {...form.register('address')} /></Field>
        <Field label={t('projects.city')}><TextInput {...form.register('city')} /></Field>
        <Field label={t('projects.startDate')}><TextInput type="date" {...form.register('startDate')} /></Field>
        <Field label={t('projects.endDate')}><TextInput type="date" {...form.register('expectedEndDate')} /></Field>
        <Field label={t('projects.team')}>
          <SelectInput value={form.watch('assignedTeamId') || ''} onChange={(event) => form.setValue('assignedTeamId', event.target.value || null)}>
            <option value="">{t('common.optional')}</option>
            {(teams.data?.items || []).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
          </SelectInput>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t('common.description')}><TextArea {...form.register('description')} /></Field>
        </div>
        </>)}
      </div>
    </Dialog>
  );
}
