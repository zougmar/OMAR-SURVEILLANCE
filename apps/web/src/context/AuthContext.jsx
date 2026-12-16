import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { queryClient } from '../lib/queryClient';
import { api, onAccessToken, onUnauthorized, refreshSession, setAccessToken } from '../services/api';
import { useI18n } from './I18nContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setLanguage } = useI18n();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);

  const applySession = useCallback((session) => {
    if (session.accessToken) setAccessToken(session.accessToken);
    if (session.user) {
      setUser(session.user);
      if (session.user.preferredLanguage) setLanguage(session.user.preferredLanguage);
    }
  }, [setLanguage]);

  useEffect(() => {
    onAccessToken(setToken);
    onUnauthorized(() => {
      setUser(null);
      setToken(null);
    });
  }, []);

  useEffect(() => {
    let active = true;
    refreshSession()
      .then((session) => {
        if (!active) return;
        setUser(session.user);
        if (session.user?.preferredLanguage) setLanguage(session.user.preferredLanguage);
      })
      .catch(() => {
        if (!active) return;
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [setLanguage]);

  const login = useCallback(async (payload) => {
    const response = await api.post('/auth/login', payload);
    queryClient.clear();
    applySession(response.data.data);
    return response.data.data.user;
  }, [applySession]);

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    queryClient.clear();
    setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    ready,
    login,
    logout,
    applySession,
  }), [user, token, ready, login, logout, applySession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
