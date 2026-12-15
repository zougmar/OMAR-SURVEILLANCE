import { asyncHandler } from './asyncHandler.js';
import { resolveScope } from '../services/scope.service.js';

export const attachScope = asyncHandler(async (req, _res, next) => {
  req.scope = await resolveScope(req.user);
  next();
});
