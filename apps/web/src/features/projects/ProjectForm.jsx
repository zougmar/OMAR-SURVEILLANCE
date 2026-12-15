import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PERMISSIONS, PROJECT_STATUSES, SERVICE_TYPES, createProjectSchema, hasPermission, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { projectsApi, teamsApi } from '../../services/resources';

export function ProjectForm({ open, onClose }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const teams = useQuery({
    queryKey: ['teams', 'options'],
    queryFn: () => teamsApi.list({ limit: 100 }),
    enabled: open && hasPermission(user?.role, PERMISSIONS.VIEW_TEAMS),
  });
  const form = useForm({
    resolver: zodResolver(createProjectSchema.extend({
      startDate: z.union([z.literal(''), z.coerce.date()]).optional().nullable(),
      expectedEndDate: z.union([z.literal(''), z.coerce.date()]).optional().nullable(),
    })),
    defaultValues: {
      title: '',
      description: '',
      clientName: '',
      address: '',
      city: '',
      serviceType: SERVICE_TYPES.CCTV,
      assignedTeamId: null,
      startDate: null,
      expectedEndDate: null,
      status: PROJECT_STATUSES.PLANNED,
    },
  });
  const mutation = useMutation({
    mutationFn: projectsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      notify(t('projects.created'), 'success');
      form.reset();
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <Dialog
      open={open}
      title={t('projects.create')}
      onClose={onClose}
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            busy={mutation.isPending}
            onClick={form.handleSubmit((values) => mutation.mutate({
              ...values,
              assignedTeamId: values.assignedTeamId || null,
              startDate: values.startDate || null,
              expectedEndDate: values.expectedEndDate || null,
            }))}
          >
            {t('common.create')}
          </Button>
        </>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2">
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
      </div>
    </Dialog>
  );
}
