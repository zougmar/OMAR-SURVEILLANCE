import { ERROR_CODES } from '@omar/shared';
import { User } from '../models/User.js';
import { toAuthUser } from '../presenters/index.js';
import { readBearerToken, verifyAccessToken } from '../services/token.service.js';
import { ApiError } from '../utils/ApiError.js';

export function createAuthenticate(deps = {}) {
  const UserModel = deps.UserModel || User;
  const verify = deps.verifyAccessToken || verifyAccessToken;

  return async function authenticate(req, _res, next) {
    try {
      const token = readBearerToken(req.get('authorization'));
      if (!token) {
        throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
      }
      let payload;
      try {
        payload = verify(token);
      } catch {
        throw new ApiError(401, 'Invalid or expired access token', ERROR_CODES.INVALID_TOKEN);
      }
      const user = await UserModel.findById(payload.sub).populate(
        'employee',
        'firstName lastName employeeCode jobTitle profileImage team employmentStatus',
      );
      if (!user) {
        throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
      }
      if (!user.isActive) {
        throw new ApiError(403, 'Account is disabled', ERROR_CODES.ACCOUNT_INACTIVE);
      }
      req.user = user;
      req.authUser = toAuthUser(user, user.employee);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authenticate = createAuthenticate();
