import { zodResolver } from '@hookform/resolvers/zod';
import { EMPLOYMENT_STATUSES, LANGUAGE_VALUES, PERMISSIONS, ROLE_VALUES, canAssignRole, createEmployeeSchema, hasPermission, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectInput, TextInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { employeesApi, teamsApi } from '../../services/resources';

export function EmployeeForm({ open, onClose }) {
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
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      jobTitle: '',
      employmentStatus: EMPLOYMENT_STATUSES.ACTIVE,
      hireDate: new Date().toISOString().slice(0, 10),
      role: 'TECHNICIAN',
      password: '',
      teamId: null,
      preferredLanguage: 'fr',
    },
  });
  const mutation = useMutation({
    mutationFn: employeesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      notify(t('employees.created'), 'success');
      form.reset();
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });
  const roles = ROLE_VALUES.filter((role) => canAssignRole(user?.role, role));

  return (
    <Dialog
      open={open}
      title={t('employees.create')}
      onClose={onClose}
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button busy={mutation.isPending} onClick={form.handleSubmit((values) => mutation.mutate({ ...values, teamId: values.teamId || null }))}>{t('common.create')}</Button>
        </>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('employees.firstName')} error={form.formState.errors.firstName}><TextInput {...form.register('firstName')} /></Field>
        <Field label={t('employees.lastName')} error={form.formState.errors.lastName}><TextInput {...form.register('lastName')} /></Field>
        <Field label={t('common.email')} error={form.formState.errors.email}><TextInput type="email" {...form.register('email')} /></Field>
        <Field label={t('common.phone')} error={form.formState.errors.phone}><TextInput {...form.register('phone')} /></Field>
        <Field label={t('employees.jobTitle')} error={form.formState.errors.jobTitle}><TextInput {...form.register('jobTitle')} /></Field>
        <Field label={t('employees.hireDate')} error={form.formState.errors.hireDate}><TextInput type="date" {...form.register('hireDate')} /></Field>
        <Field label={t('employees.role')} error={form.formState.errors.role}>
          <SelectInput {...form.register('role')}>{roles.map((role) => <option key={role} value={role}>{t(`roles.${role}`)}</option>)}</SelectInput>
        </Field>
        <Field label={t('common.status')} error={form.formState.errors.employmentStatus}>
          <SelectInput {...form.register('employmentStatus')}>
            {Object.values(EMPLOYMENT_STATUSES).map((status) => <option key={status} value={status}>{t(`employmentStatus.${status}`)}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('employees.team')}>
          <SelectInput value={form.watch('teamId') || ''} onChange={(event) => form.setValue('teamId', event.target.value || null)}>
            <option value="">{t('common.optional')}</option>
            {(teams.data?.items || []).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('employees.preferredLanguage')}>
          <SelectInput {...form.register('preferredLanguage')}>
            {LANGUAGE_VALUES.map((code) => <option key={code} value={code}>{t(`languages.${code}`)}</option>)}
          </SelectInput>
        </Field>
        <Field label={t('employees.temporaryPassword')} error={form.formState.errors.password}>
          <TextInput type="password" autoComplete="new-password" {...form.register('password')} />
        </Field>
      </div>
    </Dialog>
  );
}
