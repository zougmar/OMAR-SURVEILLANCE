import { asyncHandler } from '../middleware/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import { clearRefreshCookie, readRefreshToken, requestMeta, setRefreshCookie } from '../utils/http.js';
import { sendSuccess } from '../utils/ApiResponse.js';

function withSession(req, res, result, status = 200) {
  setRefreshCookie(res, result.refreshToken);
  const data = { accessToken: result.accessToken, user: result.user };
  if (requestMeta(req).client === 'mobile') data.refreshToken = result.refreshToken;
  return sendSuccess(res, data, { status });
}

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login({ ...req.validated.body, meta: requestMeta(req) });
  withSession(req, res, result);
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(readRefreshToken(req));
  clearRefreshCookie(res);
  sendSuccess(res, { loggedOut: true });
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(readRefreshToken(req), requestMeta(req));
  withSession(req, res, result);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.validated.body.email);
  sendSuccess(res, {
    delivered: true,
    message: 'If an account exists for that email, password reset instructions have been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.validated.body);
  sendSuccess(res, { reset: true });
});

export const me = asyncHandler(async (req, res) => {
  sendSuccess(res, req.authUser);
});
