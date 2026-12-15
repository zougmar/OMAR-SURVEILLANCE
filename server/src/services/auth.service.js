import { ERROR_CODES } from '@omar/shared';
import { env } from '../config/env.js';
import { Employee } from '../models/Employee.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { User } from '../models/User.js';
import { toAuthUser } from '../presenters/index.js';
import { ApiError } from '../utils/ApiError.js';
import { durationToMs, generateOpaqueToken, hashOpaqueToken } from '../utils/tokens.js';
import { recordActivity } from './activity.service.js';
import { sendPasswordResetEmail } from './mailer.service.js';
import { hashPassword, verifyPassword } from './password.service.js';
import { deleteImage, prepareImage } from './storage.service.js';
import { signAccessToken } from './token.service.js';

const employeeFields = 'firstName lastName employeeCode jobTitle profileImage';
let dummyHashPromise;

async function dummyVerify(password) {
  if (!dummyHashPromise) dummyHashPromise = hashPassword('not-a-real-account-password');
  await verifyPassword(password, await dummyHashPromise);
}

async function issueSession(user, meta = {}) {
  const refreshToken = generateOpaqueToken();
  await RefreshSession.create({
    user: user._id,
    tokenHash: hashOpaqueToken(refreshToken),
    expiresAt: new Date(Date.now() + durationToMs(env.jwtRefreshExpiresIn)),
    userAgent: meta.userAgent || '',
    ip: meta.ip || '',
  });
  return {
    accessToken: signAccessToken(user),
    refreshToken,
  };
}

async function loadAuthUser(userId) {
  return User.findById(userId).populate('employee', employeeFields);
}

export async function login({ email, password, meta }) {
  const user = await User.findOne({ email }).select('+passwordHash').populate('employee', employeeFields);
  if (!user) {
    await dummyVerify(password);
    throw new ApiError(401, 'Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
  }
  const matches = await verifyPassword(password, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is disabled', ERROR_CODES.ACCOUNT_INACTIVE);
  }
  await User.updateOne({ _id: user._id }, { $set: { lastLogin: new Date() } });
  user.lastLogin = new Date();
  const tokens = await issueSession(user, meta);
  const name = user.employee ? `${user.employee.firstName} ${user.employee.lastName}`.trim() : user.email;
  await recordActivity({
    type: 'auth.login',
    actorId: user._id,
    messageKey: 'activity.auth.login',
    params: { name },
  });
  return { ...tokens, user: toAuthUser(user, user.employee) };
}

export async function logout(refreshToken) {
  if (!refreshToken) return;
  await RefreshSession.updateOne(
    { tokenHash: hashOpaqueToken(refreshToken), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function refresh(refreshToken, meta) {
  if (!refreshToken) {
    throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
  }
  const session = await RefreshSession.findOne({ tokenHash: hashOpaqueToken(refreshToken) });
  if (!session) {
    throw new ApiError(401, 'Invalid refresh token', ERROR_CODES.INVALID_TOKEN);
  }
  if (session.revokedAt) {
    await RefreshSession.updateMany(
      { user: session.user, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new ApiError(401, 'Refresh token reuse detected', ERROR_CODES.TOKEN_REUSE);
  }
  if (session.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(401, 'Invalid refresh token', ERROR_CODES.INVALID_TOKEN);
  }
  const user = await loadAuthUser(session.user);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
  }
  const tokens = await issueSession(user, meta);
  const replacement = await RefreshSession.findOne({ tokenHash: hashOpaqueToken(tokens.refreshToken) }).select('_id');
  session.revokedAt = new Date();
  session.replacedBy = replacement?._id || null;
  await session.save();
  return { ...tokens, user: toAuthUser(user, user.employee) };
}

export async function forgotPassword(email) {
  const user = await User.findOne({ email, isActive: true }).select('_id email');
  if (!user) return;
  const token = generateOpaqueToken();
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordResetTokenHash: hashOpaqueToken(token),
        passwordResetExpires: new Date(Date.now() + 30 * 60 * 1000),
      },
    },
  );
  const resetUrl = `${env.webUrl}/reset-password?token=${encodeURIComponent(token)}`;
  await sendPasswordResetEmail({ to: user.email, resetUrl });
}

export async function resetPassword({ token, password }) {
  const user = await User.findOne({
    passwordResetTokenHash: hashOpaqueToken(token),
    passwordResetExpires: { $gt: new Date() },
    isActive: true,
  }).select('_id');
  if (!user) {
    throw new ApiError(400, 'Invalid or expired reset token', ERROR_CODES.INVALID_TOKEN);
  }
  await User.updateOne(
    { _id: user._id },
    {
      $set: { passwordHash: await hashPassword(password) },
      $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 },
    },
  );
  await RefreshSession.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function changePassword(userId, { currentPassword, newPassword }, meta) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
  }
  const matches = await verifyPassword(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
  }
  await User.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(newPassword) } });
  await RefreshSession.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  const fresh = await loadAuthUser(user._id);
  const tokens = await issueSession(fresh, meta);
  return { ...tokens, user: toAuthUser(fresh, fresh.employee) };
}

export async function updatePreferences(userId, { preferredLanguage }) {
  await User.updateOne({ _id: userId }, { $set: { preferredLanguage } });
  const user = await loadAuthUser(userId);
  return toAuthUser(user, user.employee);
}

export async function updateProfilePhoto(userId, file) {
  if (!file) throw new ApiError(400, 'Choose a photo', ERROR_CODES.VALIDATION_ERROR);
  const saved = prepareImage(file);
  const user = await loadAuthUser(userId);
  if (!user?.employee?._id) throw new ApiError(404, 'Employee not found', ERROR_CODES.NOT_FOUND);
  const previous = user.employee.profileImage;
  await Employee.updateOne({ _id: user.employee._id }, {
    $set: {
      profileImage: saved.key,
      profileImageData: saved.buffer,
      profileImageType: saved.mimeType,
    },
  });
  if (previous && previous !== saved.key) await deleteImage(previous);
  const fresh = await loadAuthUser(userId);
  return toAuthUser(fresh, fresh.employee);
}

export async function removeProfilePhoto(userId) {
  const user = await loadAuthUser(userId);
  const previous = user?.employee?.profileImage;
  if (user?.employee?._id && previous) {
    await Employee.updateOne({ _id: user.employee._id }, {
      $set: { profileImage: null, profileImageData: null, profileImageType: null },
    });
    await deleteImage(previous);
  }
  const fresh = await loadAuthUser(userId);
  return toAuthUser(fresh, fresh.employee);
}
