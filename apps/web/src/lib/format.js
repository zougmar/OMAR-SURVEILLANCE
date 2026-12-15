export function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDate(value, language) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr', {
    dateStyle: 'medium',
  }).format(date);
}

export function formatTime(value, language) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function translateValidation(t, message) {
  if (!message) return t('validation.invalid');
  const key = message.startsWith('validation.') ? message : `validation.${message}`;
  const translated = t(key);
  return translated === key ? t('validation.invalid') : translated;
}
