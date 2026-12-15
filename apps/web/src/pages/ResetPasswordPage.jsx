import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordSchema, resolveErrorMessage } from '@omar/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Field, TextInput } from '../components/ui/Field';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { accountApi } from '../services/resources';

export function ResetPasswordPage() {
  const { t } = useI18n();
  const { notify } = useToast();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [done, setDone] = useState(false);
  const form = useForm({ resolver: zodResolver(resetPasswordSchema), defaultValues: { token, password: '' } });

  async function onSubmit(values) {
    try {
      await accountApi.resetPassword(values);
      setDone(true);
    } catch (error) {
      notify(resolveErrorMessage(error, t), 'danger');
    }
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <h1 className="text-2xl font-semibold text-ink">{t('auth.resetTitle')}</h1>
      <p className="text-sm text-muted">{t('auth.resetSubtitle')}</p>
      {done ? <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-success" role="status">{t('auth.resetSuccess')}</p> : null}
      {!token ? <p className="text-sm text-danger">{t('validation.token.invalid')}</p> : null}
      <input type="hidden" {...form.register('token')} />
      <Field label={t('settings.newPassword')} error={form.formState.errors.password}>
        <TextInput type="password" autoComplete="new-password" {...form.register('password')} />
      </Field>
      <Button type="submit" className="w-full" busy={form.formState.isSubmitting} disabled={!token}>{t('auth.resetSubmit')}</Button>
      <Link className="block text-sm font-medium text-electric" to="/login">{t('common.signIn')}</Link>
    </form>
  );
}
