import { zodResolver } from '@hookform/resolvers/zod';
import { formatPersonName, resetEmployeePasswordSchema, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, TextInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { employeesApi } from '../../services/resources';

export function PasswordForm({ open, employee, onClose }) {
  const { t } = useI18n();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const form = useForm({
    resolver: zodResolver(resetEmployeePasswordSchema),
    defaultValues: { password: '' },
  });
  const mutation = useMutation({
    mutationFn: (values) => employeesApi.resetPassword(employee.id, values.password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      notify(t('employees.passwordChanged'), 'success');
      form.reset();
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <Dialog
      open={open}
      title={t('employees.changePassword')}
      description={employee ? `${formatPersonName(employee)}. ${t('employees.passwordHelp')}` : t('employees.passwordHelp')}
      onClose={onClose}
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button busy={mutation.isPending} onClick={form.handleSubmit((values) => mutation.mutate(values))}>{t('common.save')}</Button>
        </>
      )}
    >
      <Field label={t('settings.newPassword')} error={form.formState.errors.password}>
        <TextInput type="password" autoComplete="new-password" {...form.register('password')} />
      </Field>
    </Dialog>
  );
}
