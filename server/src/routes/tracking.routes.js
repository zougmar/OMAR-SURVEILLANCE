import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { checkIn, checkOut, employeeHistory, employeeLocation, live, location, status } from '../controllers/tracking.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { locationLimiter } from '../middleware/rateLimit.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import {
  dateRequest,
  locationUpdateRequest,
  trackingCheckInRequest,
  trackingCheckOutRequest,
  trackingEmployeeRequest,
  trackingHistoryRequest,
} from '../validators/index.js';

export const trackingRouter = Router();

trackingRouter.use(authenticate, attachScope);
trackingRouter.post('/check-in', authorize(PERMISSIONS.CHECK_IN_OUT), validate(trackingCheckInRequest), checkIn);
trackingRouter.post('/check-out', authorize(PERMISSIONS.CHECK_IN_OUT), validate(trackingCheckOutRequest), checkOut);
trackingRouter.post('/location', authorize(PERMISSIONS.CHECK_IN_OUT), locationLimiter, validate(locationUpdateRequest), location);
trackingRouter.get('/live', authorize(PERMISSIONS.VIEW_LIVE_TRACKING), validate(dateRequest), live);
trackingRouter.get('/status', authorize(PERMISSIONS.CHECK_IN_OUT, PERMISSIONS.VIEW_OWN_ATTENDANCE, PERMISSIONS.VIEW_LIVE_TRACKING), validate(dateRequest), status);
trackingRouter.get('/employees/:employeeId/location', validate(trackingEmployeeRequest), employeeLocation);
trackingRouter.get('/employees/:employeeId/history', validate(trackingHistoryRequest), employeeHistory);
