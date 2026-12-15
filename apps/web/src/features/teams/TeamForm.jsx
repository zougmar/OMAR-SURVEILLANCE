import { zodResolver } from '@hookform/resolvers/zod';
import { createTeamSchema, formatPersonName, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/Field';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { employeesApi, teamsApi } from '../../services/resources';

export function TeamForm({ open, onClose, team = null }) {
  const { t } = useI18n();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const employees = useQuery({
    queryKey: ['employees', 'team-options'],
    queryFn: () => employeesApi.list({ limit: 100 }),
    enabled: open,
  });
  const form = useForm({
    resolver: zodResolver(createTeamSchema),
    defaultValues: { name: '', description: '', leaderId: null, memberIds: [] },
  });
  const leaderId = form.watch('leaderId') || '';
  const memberIds = form.watch('memberIds') || [];
  const people = employees.data?.items || [];

  useEffect(() => {
    if (!open) return;
    const leader = team?.leader?.id || null;
    form.reset({
      name: team?.name || '',
      description: team?.description || '',
      leaderId: leader,
      memberIds: (team?.members || []).map((member) => member.id).filter((id) => id && id !== leader),
    });
  }, [open, team, form]);

  const mutation = useMutation({
    mutationFn: (body) => (team ? teamsApi.update(team.id, body) : teamsApi.create(body)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      notify(t(team ? 'teams.updated' : 'teams.created'), 'success');
      form.reset();
      onClose();
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  function toggleMember(id) {
    if (id === leaderId) return;
    const current = form.getValues('memberIds') || [];
    form.setValue(
      'memberIds',
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
      { shouldDirty: true },
    );
  }

  return (
    <Dialog
      open={open}
      title={team ? t('teams.edit') : t('teams.create')}
      onClose={onClose}
      width="max-w-xl"
      footer={(
        <>
          <Button tone="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            busy={mutation.isPending}
            onClick={form.handleSubmit((values) => {
              const nextLeader = values.leaderId || null;
              mutation.mutate({
                name: values.name,
                description: values.description || '',
                leaderId: nextLeader,
                memberIds: [...new Set([...(values.memberIds || []), ...(nextLeader ? [nextLeader] : [])])],
              });
            })}
          >
            {team ? t('common.save') : t('common.create')}
          </Button>
        </>
      )}
    >
      <div className="grid gap-4">
        <Field label={t('teams.name')} error={form.formState.errors.name}><TextInput {...form.register('name')} /></Field>
        <Field label={t('common.description')} error={form.formState.errors.description}><TextArea {...form.register('description')} /></Field>
        <Field label={t('teams.leader')} error={form.formState.errors.leaderId}>
          <SelectInput value={leaderId} onChange={(event) => form.setValue('leaderId', event.target.value || null, { shouldValidate: true })}>
            <option value="">{t('common.optional')}</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>{formatPersonName(person)} · {person.employeeCode}</option>
            ))}
          </SelectInput>
        </Field>
        <div>
          <p className="text-sm font-medium text-ink">{t('teams.members')}</p>
          {people.length === 0 ? <p className="mt-2 text-sm text-muted">{t('employees.emptyTitle')}</p> : (
            <div className="mt-2 max-h-48 space-y-2 overflow-auto rounded-xl border border-slate-200 p-3">
              {people.map((person) => {
                const isLeader = person.id === leaderId;
                const checked = isLeader || memberIds.includes(person.id);
                return (
                  <label key={person.id} className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={checked} disabled={isLeader} onChange={() => toggleMember(person.id)} />
                    <span>{formatPersonName(person)} · {person.jobTitle}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
