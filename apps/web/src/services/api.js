import axios from 'axios';

const configured = import.meta.env.VITE_API_BASE_URL;
const productionBuild = import.meta.env.MODE === 'production';
export const API_BASE_URL = productionBuild
  ? '/api/v1'
  : (configured || 'http://localhost:5000/api/v1').replace(/\/$/, '');

let accessToken = null;
let tokenHandler = () => {};
let unauthorizedHandler = () => {};

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
  tokenHandler(accessToken);
}

export function onAccessToken(handler) {
  tokenHandler = handler;
}

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

export function socketUrl() {
  if (API_BASE_URL.startsWith('/')) return window.location.origin;
  return new URL(API_BASE_URL).origin;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let refreshPromise = null;

export function refreshSession() {
  refreshPromise = refreshPromise || refreshClient.post('/auth/refresh', {})
    .then((response) => {
      setAccessToken(response.data.data.accessToken);
      return response.data.data;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

function releaseMultipart(config) {
  if (typeof FormData === 'undefined' || !(config?.data instanceof FormData) || !config.headers) return;
  if (typeof config.headers.setContentType === 'function') {
    config.headers.setContentType(false);
    return;
  }
  delete config.headers['Content-Type'];
  delete config.headers['content-type'];
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  releaseMultipart(config);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config || {};
    const url = original.url || '';
    const status = error.response?.status;
    const skip = ['/auth/login', '/auth/refresh', '/auth/forgot-password', '/auth/reset-password']
      .some((path) => url.includes(path));
    if (status === 401 && !original._retry && !skip) {
      original._retry = true;
      try {
        const session = await refreshSession();
        if (original.headers && typeof original.headers.set === 'function') {
          original.headers.set('Authorization', `Bearer ${session.accessToken}`);
        } else {
          original.headers = { ...(original.headers || {}), Authorization: `Bearer ${session.accessToken}` };
        }
        releaseMultipart(original);
        return api(original);
      } catch (refreshError) {
        setAccessToken(null);
        unauthorizedHandler();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);
