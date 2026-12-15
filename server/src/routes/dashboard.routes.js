import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { calendar, calendarDay, home, overview } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { calendarDayRequest, dateRequest, monthRequest } from '../validators/index.js';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate, attachScope, authorize(PERMISSIONS.VIEW_DASHBOARD));
dashboardRouter.get('/overview', validate(dateRequest), overview);
dashboardRouter.get('/home', validate(dateRequest), home);
dashboardRouter.get('/calendar/day', validate(calendarDayRequest), calendarDay);
dashboardRouter.get('/calendar', validate(monthRequest), calendar);
