import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { checkIn, checkOut, history, today } from '../controllers/attendance.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { attendanceOutRequest, attendanceRequest, dateRequest, listRequest } from '../validators/index.js';

export const attendanceRouter = Router();
attendanceRouter.use(authenticate, attachScope);
attendanceRouter.post('/check-in', authorize(PERMISSIONS.CHECK_IN_OUT), validate(attendanceRequest), checkIn);
attendanceRouter.post('/check-out', authorize(PERMISSIONS.CHECK_IN_OUT), validate(attendanceOutRequest), checkOut);
attendanceRouter.get('/today', authorize(PERMISSIONS.VIEW_OWN_ATTENDANCE, PERMISSIONS.CHECK_IN_OUT), validate(dateRequest), today);
attendanceRouter.get('/me', authorize(PERMISSIONS.VIEW_OWN_ATTENDANCE, PERMISSIONS.CHECK_IN_OUT), validate(listRequest), history);
