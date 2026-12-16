import { zodResolver } from '@hookform/resolvers/zod';
import { EMPLOYMENT_STATUSES, LANGUAGE_VALUES, PERMISSIONS, ROLE_VALUES, canAssignRole, createEmployeeSchema, hasPermission, resolveErrorMessage, updateEmployeeSchema } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectInput, TextInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { employeesApi, teamsApi } from '../../services/resources';

function dateValue(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export function EmployeeForm({ open, onClose, employee = null }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const editing = Boolean(employee);
  const teams = useQuery({
    queryKey: ['teams', 'options'],
    queryFn: () => teamsApi.list({ limit: 100 }),
    enabled: open && hasPermission(user?.role, PERMISSIONS.VIEW_TEAMS),
  });
  const form = useForm({
    resolver: zodResolver(editing ? updateEmployeeSchema : createEmployeeSchema),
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
  useEffect(() => {
    if (!open) return;
    form.reset(editing ? {
      firstName: employee.firstName || '',
      lastName: employee.lastName || '',
      email: employee.email || '',
      phone: employee.phone || '',
      jobTitle: employee.jobTitle || '',
      employmentStatus: employee.employmentStatus || EMPLOYMENT_STATUSES.ACTIVE,
      hireDate: dateValue(employee.hireDate),
      teamId: employee.team?.id || null,
      preferredLanguage: employee.preferredLanguage || 'fr',
    } : {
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
    });
  }, [open, employee, editing, form]);
  const mutation = useMutation({
    mutationFn: (values) => (editing ? employeesApi.update(employee.id, values) : employeesApi.create(values)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      notify(t(editing ? 'employees.updated' : 'employees.created'), 'success');
      form.reset();
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });
  const roles = ROLE_VALUES.filter((role) => canAssignRole(user?.role, role));

  return (
    <Dialog
      open={open}
      title={t(editing ? 'employees.edit' : 'employees.create')}
      onClose={onClose}
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button busy={mutation.isPending} onClick={form.handleSubmit((values) => mutation.mutate({ ...values, teamId: values.teamId || null }))}>{t(editing ? 'common.save' : 'common.create')}</Button>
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
        {editing ? null : (
          <Field label={t('employees.role')} error={form.formState.errors.role}>
            <SelectInput {...form.register('role')}>{roles.map((role) => <option key={role} value={role}>{t(`roles.${role}`)}</option>)}</SelectInput>
          </Field>
        )}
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
        {editing ? null : (
          <Field label={t('employees.temporaryPassword')} error={form.formState.errors.password}>
            <TextInput type="password" autoComplete="new-password" {...form.register('password')} />
          </Field>
        )}
      </div>
    </Dialog>
  );
}
