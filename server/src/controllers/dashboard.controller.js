import { asyncHandler } from '../middleware/asyncHandler.js';
import * as calendarService from '../services/calendar.service.js';
import * as dashboardService from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { serverLocalDate } from '../utils/tokens.js';

export const overview = asyncHandler(async (req, res) => {
  const date = req.validated.query.date || serverLocalDate();
  sendSuccess(res, await dashboardService.getOverview(req.user, req.scope, date));
});

export const home = asyncHandler(async (req, res) => {
  const date = req.validated.query.date || serverLocalDate();
  sendSuccess(res, await dashboardService.getHome(req.user, req.scope, date));
});

export const calendar = asyncHandler(async (req, res) => {
  sendSuccess(res, await calendarService.getCalendar(req.user, req.validated.query.month));
});

export const calendarDay = asyncHandler(async (req, res) => {
  sendSuccess(res, await calendarService.getCalendarDay(req.user, req.validated.query.date));
});
