import { LANGUAGE_VALUES } from '@omar/shared';
import { useI18n } from '../../context/I18nContext';

export function LanguageSwitcher({ value, onChange, labelledBy, className = '' }) {
  const { t, language } = useI18n();
  return (
    <select
      aria-label={t('common.language')}
      aria-labelledby={labelledBy}
      className={`rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm ${className}`}
      value={value || language}
      onChange={(event) => onChange(event.target.value)}
    >
      {LANGUAGE_VALUES.map((code) => (
        <option key={code} value={code}>{t(`languages.${code}`)}</option>
      ))}
    </select>
  );
}
