import { asyncHandler } from '../middleware/asyncHandler.js';
import * as reportService from '../services/report.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { serverLocalDate } from '../utils/tokens.js';

export const submit = asyncHandler(async (req, res) => {
  sendSuccess(res, await reportService.submitDailyReport(req.user, req.scope, req.validated.body), { status: 201 });
});

export const today = asyncHandler(async (req, res) => {
  const date = req.validated.query.date || serverLocalDate();
  sendSuccess(res, await reportService.todaysReport(req.scope, date));
});
