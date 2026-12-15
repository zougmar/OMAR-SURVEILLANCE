import { env } from '../config/env.js';
import { durationToMs } from './tokens.js';

export const REFRESH_COOKIE = 'omar_refresh';

export function requestMeta(req) {
  return {
    ip: String(req.ip || '').slice(0, 64),
    userAgent: String(req.get('user-agent') || '').slice(0, 200),
    client: req.get('x-client') === 'mobile' ? 'mobile' : 'web',
  };
}

export function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: durationToMs(env.jwtRefreshExpiresIn),
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });
}

export function readRefreshToken(req) {
  const bodyToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
  return bodyToken || req.cookies?.[REFRESH_COOKIE] || '';
}
