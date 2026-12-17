import { zodResolver } from '@hookform/resolvers/zod';
import { resolveErrorMessage, loginSchema } from '@omar/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/Button';
import { Field, TextInput } from '../../components/ui/Field';

export function LoginForm() {
  const { t } = useI18n();
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values) {
    try {
      await login(values);
      navigate('/');
    } catch (error) {
      notify(resolveErrorMessage(error, t), 'danger');
    }
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div>
        <h1 className="text-2xl font-semibold text-ink">{t('auth.loginTitle')}</h1>
        <p className="mt-1 text-sm text-muted">{t('auth.loginSubtitle')}</p>
      </div>
      <Field label={t('common.email')} error={form.formState.errors.email}>
        <TextInput type="email" autoComplete="username" error={form.formState.errors.email} {...form.register('email')} />
      </Field>
      <Field label={t('common.password')} error={form.formState.errors.password}>
        <TextInput type={show ? 'text' : 'password'} autoComplete="current-password" error={form.formState.errors.password} {...form.register('password')} />
      </Field>
      <button type="button" className="block text-start text-sm font-medium text-electric" onClick={() => setShow((value) => !value)}>
        {show ? t('auth.hidePassword') : t('auth.showPassword')}
      </button>
      <Button type="submit" className="w-full" busy={form.formState.isSubmitting}>{t('common.signIn')}</Button>
      <Link className="block text-sm font-medium text-electric" to="/forgot-password">{t('auth.forgotPassword')}</Link>
    </form>
  );
}
