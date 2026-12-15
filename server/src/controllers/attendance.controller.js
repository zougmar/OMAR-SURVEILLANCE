import { asyncHandler } from '../middleware/asyncHandler.js';
import * as attendanceService from '../services/attendance.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { serverLocalDate } from '../utils/tokens.js';

export const checkIn = asyncHandler(async (req, res) => {
  sendSuccess(res, await attendanceService.checkIn(req.user, req.scope, req.validated.body), { status: 201 });
});

export const checkOut = asyncHandler(async (req, res) => {
  sendSuccess(res, await attendanceService.checkOut(req.user, req.scope, req.validated.body));
});

export const today = asyncHandler(async (req, res) => {
  const date = req.validated.query.date || serverLocalDate();
  sendSuccess(res, await attendanceService.todaysAttendance(req.scope, date));
});

export const history = asyncHandler(async (req, res) => {
  const result = await attendanceService.attendanceHistory(req.scope, req.validated.query);
  sendSuccess(res, result.items, { meta: result.meta });
});
