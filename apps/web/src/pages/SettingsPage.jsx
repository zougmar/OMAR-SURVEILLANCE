import { zodResolver } from '@hookform/resolvers/zod';
import { LANGUAGE_VALUES, changePasswordSchema, resolveErrorMessage } from '@omar/shared';
import { useForm } from 'react-hook-form';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Field, SelectInput, TextInput } from '../components/ui/Field';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../hooks/useAuth';
import { ThemeToggle } from '../components/shared/ThemeToggle';
import { accountApi } from '../services/resources';

export function SettingsPage() {
  const { t, language, setLanguage } = useI18n();
  const { user, applySession } = useAuth();
  const { notify } = useToast();
  const passwordForm = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  async function saveLanguage(event) {
    const preferredLanguage = event.target.value;
    setLanguage(preferredLanguage);
    try {
      const next = await accountApi.updateLanguage(preferredLanguage);
      applySession({ user: next });
      notify(t('settings.languageUpdated'), 'success');
    } catch (error) {
      notify(resolveErrorMessage(error, t), 'danger');
    }
  }

  async function savePassword(values) {
    try {
      const session = await accountApi.changePassword(values);
      applySession(session);
      passwordForm.reset();
      notify(t('settings.passwordUpdated'), 'success');
    } catch (error) {
      notify(resolveErrorMessage(error, t), 'danger');
    }
  }

  return (
    <section className="mx-auto max-w-2xl">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <div className="space-y-4">
        <article className="rounded-2xl bg-white p-5 shadow-card">
          <h2 className="text-base font-semibold">{t('settings.appearance')}</h2>
          <p className="mb-4 mt-1 text-xs text-muted">{t('settings.appearanceHelp')}</p>
          <ThemeToggle labelled />
        </article>
        <article className="rounded-2xl bg-white p-5 shadow-card">
          <h2 className="text-base font-semibold">{t('settings.account')}</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div><dt className="text-muted">{t('common.email')}</dt><dd>{user?.email}</dd></div>
            <div><dt className="text-muted">{t('profile.role')}</dt><dd>{user ? t(`roles.${user.role}`) : '—'}</dd></div>
          </dl>
          <label className="mt-4 block text-sm">
            <span className="font-medium">{t('common.language')}</span>
            <p className="mb-2 text-xs text-muted">{t('settings.languageHelp')}</p>
            <SelectInput value={language} onChange={saveLanguage}>
              {LANGUAGE_VALUES.map((code) => <option key={code} value={code}>{t(`languages.${code}`)}</option>)}
            </SelectInput>
          </label>
        </article>
        <form className="rounded-2xl bg-white p-5 shadow-card" onSubmit={passwordForm.handleSubmit(savePassword)}>
          <h2 className="text-base font-semibold">{t('settings.passwordSection')}</h2>
          <div className="mt-4 grid gap-4">
            <Field label={t('settings.currentPassword')} error={passwordForm.formState.errors.currentPassword}>
              <TextInput type="password" autoComplete="current-password" {...passwordForm.register('currentPassword')} />
            </Field>
            <Field label={t('settings.newPassword')} error={passwordForm.formState.errors.newPassword}>
              <TextInput type="password" autoComplete="new-password" {...passwordForm.register('newPassword')} />
            </Field>
            <Button type="submit" busy={passwordForm.formState.isSubmitting}>{t('common.save')}</Button>
          </div>
        </form>
      </div>
    </section>
  );
}
