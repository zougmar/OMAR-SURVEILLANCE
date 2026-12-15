import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema, resolveErrorMessage } from '@omar/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Field, TextInput } from '../components/ui/Field';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { accountApi } from '../services/resources';

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const { notify } = useToast();
  const [done, setDone] = useState(false);
  const form = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  async function onSubmit(values) {
    try {
      await accountApi.forgotPassword(values.email);
      setDone(true);
    } catch (error) {
      notify(resolveErrorMessage(error, t), 'danger');
    }
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <h1 className="text-2xl font-semibold text-ink">{t('auth.forgotTitle')}</h1>
      <p className="text-sm text-muted">{t('auth.forgotSubtitle')}</p>
      {done ? <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-success" role="status">{t('auth.forgotSuccess')}</p> : null}
      <Field label={t('common.email')} error={form.formState.errors.email}>
        <TextInput type="email" autoComplete="email" {...form.register('email')} />
      </Field>
      <Button type="submit" className="w-full" busy={form.formState.isSubmitting}>{t('auth.forgotSubmit')}</Button>
      <Link className="block text-sm font-medium text-electric" to="/login">{t('common.back')}</Link>
    </form>
  );
}
