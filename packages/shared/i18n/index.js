import { DEFAULT_LANGUAGE, LANGUAGE_VALUES } from '../constants/index.js';
import { ar } from '../locales/ar.js';
import { en } from '../locales/en.js';
import { fr } from '../locales/fr.js';

export const catalogs = { fr, ar, en };

export function isLanguage(value) {
  return LANGUAGE_VALUES.includes(value);
}

export function directionFor(language) {
  return language === 'ar' ? 'rtl' : 'ltr';
}

function lookup(catalog, key) {
  const parts = key.split('.');
  let node = catalog;
  for (let index = 0; index < parts.length; index += 1) {
    if (!node || typeof node !== 'object') return undefined;
    const part = parts[index];
    if (node[part] !== undefined) {
      node = node[part];
      continue;
    }
    const remainder = parts.slice(index).join('.');
    return node[remainder];
  }
  return node;
}

export function translate(language, key, params = {}) {
  const primary = catalogs[language] || catalogs[DEFAULT_LANGUAGE];
  const value = lookup(primary, key) ?? lookup(catalogs[DEFAULT_LANGUAGE], key) ?? key;
  if (typeof value !== 'string') return key;
  return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, token) => (
    params[token] === undefined || params[token] === null ? '' : String(params[token])
  ));
}

export function catalogKeyPaths(catalog, prefix = '') {
  return Object.entries(catalog).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return catalogKeyPaths(value, path);
    }
    return [path];
  });
}

export function resolveErrorMessage(error, t) {
  const data = error?.response?.data;
  const code = data?.code;
  if (code) {
    const translated = t(`errors.${code}`);
    if (translated !== `errors.${code}`) return translated;
  }
  const fieldMessage = data?.errors?.[0]?.message;
  if (fieldMessage) {
    const translated = t(`validation.${fieldMessage}`);
    if (translated !== `validation.${fieldMessage}`) return translated;
  }
  if (!error?.response) return t('errors.NETWORK');
  return t('common.unexpectedError');
}
