import { DEFAULT_LANGUAGE, directionFor, isLanguage, translate } from '@omar/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const I18nContext = createContext(null);
const STORAGE_KEY = 'omar.lang';

function initialLanguage() {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return isLanguage(stored) ? stored : DEFAULT_LANGUAGE;
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = directionFor(language);
  }, [language]);

  const setLanguage = useCallback((next) => {
    if (!isLanguage(next)) return;
    window.localStorage.setItem(STORAGE_KEY, next);
    setLanguageState(next);
  }, []);

  const t = useCallback((key, params) => translate(language, key, params), [language]);

  const value = useMemo(() => ({
    language,
    direction: directionFor(language),
    setLanguage,
    t,
  }), [language, setLanguage, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider');
  return context;
}
