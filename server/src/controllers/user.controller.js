import { asyncHandler } from '../middleware/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import { requestMeta, setRefreshCookie } from '../utils/http.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updatePreferences(req.user._id, req.validated.body);
  sendSuccess(res, user);
});

export const updatePhoto = asyncHandler(async (req, res) => {
  const user = await authService.updateProfilePhoto(req.user._id, req.file);
  sendSuccess(res, user);
});

export const removePhoto = asyncHandler(async (req, res) => {
  const user = await authService.removeProfilePhoto(req.user._id);
  sendSuccess(res, user);
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user._id, req.validated.body, requestMeta(req));
  setRefreshCookie(res, result.refreshToken);
  const data = { accessToken: result.accessToken, user: result.user };
  if (requestMeta(req).client === 'mobile') data.refreshToken = result.refreshToken;
  sendSuccess(res, data);
});
