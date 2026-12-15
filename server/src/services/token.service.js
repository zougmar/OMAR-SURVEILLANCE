import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { ERROR_CODES } from '@omar/shared';

const ISSUER = 'omar-surveillance';
const AUDIENCE = 'omar-clients';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id || user.id), typ: 'access' },
    env.jwtAccessSecret,
    {
      expiresIn: env.jwtAccessExpiresIn,
      issuer: ISSUER,
      audience: AUDIENCE,
    },
  );
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwtAccessSecret, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  if (payload.typ !== 'access' || !payload.sub) {
    throw new ApiError(401, 'Invalid access token', ERROR_CODES.INVALID_TOKEN);
  }
  return payload;
}

export function readBearerToken(header) {
  if (!header || !header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}
