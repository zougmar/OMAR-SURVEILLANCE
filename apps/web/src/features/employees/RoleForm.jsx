import { ROLE_VALUES, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { employeesApi } from '../../services/resources';

export function RoleForm({ open, employee, onClose }) {
  const { t } = useI18n();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [role, setRole] = useState(employee?.role || 'TECHNICIAN');

  useEffect(() => {
    if (open) setRole(employee?.role || 'TECHNICIAN');
  }, [open, employee]);

  const mutation = useMutation({
    mutationFn: () => employeesApi.updateRole(employee.id, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      notify(t('employees.roleUpdated'), 'success');
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <Dialog
      open={open}
      title={t('employees.changeRole')}
      description={t('employees.roleHelp')}
      onClose={onClose}
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button busy={mutation.isPending} onClick={() => mutation.mutate()}>{t('common.save')}</Button>
        </>
      )}
    >
      <Field label={t('employees.role')}>
        <SelectInput value={role} onChange={(event) => setRole(event.target.value)}>
          {ROLE_VALUES.map((value) => <option key={value} value={value}>{t(`roles.${value}`)}</option>)}
        </SelectInput>
      </Field>
    </Dialog>
  );
}
