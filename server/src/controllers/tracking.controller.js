import { asyncHandler } from '../middleware/asyncHandler.js';
import * as trackingService from '../services/tracking.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { serverLocalDate } from '../utils/tokens.js';

export const checkIn = asyncHandler(async (req, res) => {
  sendSuccess(res, await trackingService.startShift(req.user, req.scope, req.validated.body), { status: 201 });
});

export const checkOut = asyncHandler(async (req, res) => {
  sendSuccess(res, await trackingService.endShift(req.user, req.scope, req.validated.body));
});

export const location = asyncHandler(async (req, res) => {
  sendSuccess(res, await trackingService.recordLocation(req.user, req.scope, req.validated.body), { status: 201 });
});

export const live = asyncHandler(async (req, res) => {
  const date = req.validated.query.date || serverLocalDate();
  sendSuccess(res, await trackingService.liveBoard(req.user, req.scope, date));
});

export const status = asyncHandler(async (req, res) => {
  const date = req.validated.query.date || serverLocalDate();
  sendSuccess(res, await trackingService.ownStatus(req.user, req.scope, date));
});

export const employeeLocation = asyncHandler(async (req, res) => {
  const date = req.validated.query.date || serverLocalDate();
  sendSuccess(res, await trackingService.latestForEmployee(req.user, req.scope, req.validated.params.employeeId, date));
});

export const employeeHistory = asyncHandler(async (req, res) => {
  const result = await trackingService.historyForEmployee(req.user, req.scope, req.validated.params.employeeId, req.validated.query);
  sendSuccess(res, result.items, { meta: result.meta });
});
