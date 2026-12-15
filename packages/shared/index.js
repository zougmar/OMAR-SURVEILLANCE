export * from './constants/index.js';
export * from './permissions/index.js';
export * from './schemas/index.js';
export * from './tracking/index.js';
export {
  catalogs,
  catalogKeyPaths,
  directionFor,
  isLanguage,
  resolveErrorMessage,
  translate,
} from './i18n/index.js';

export function formatPersonName(person) {
  if (!person) return '';
  return [person.firstName, person.lastName].filter(Boolean).join(' ');
}

export function isNearLocalToday(localDate, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(localDate || '')) return false;
  const [year, month, day] = localDate.split('-').map(Number);
  const target = Date.UTC(year, month - 1, day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.abs(target - today);
  return diff <= 24 * 60 * 60 * 1000;
}
