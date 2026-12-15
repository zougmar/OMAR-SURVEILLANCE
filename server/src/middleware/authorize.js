import { ERROR_CODES, hasAnyPermission } from '@omar/shared';
import { ApiError } from '../utils/ApiError.js';

export function authorize(...permissions) {
  return (req, _res, next) => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED));
      return;
    }
    if (!hasAnyPermission(req.user.role, permissions)) {
      next(new ApiError(403, 'You do not have permission to perform this action', ERROR_CODES.FORBIDDEN));
      return;
    }
    next();
  };
}
