import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { submit, today } from '../controllers/report.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { dateRequest, reportRequest } from '../validators/index.js';

export const reportRouter = Router();
reportRouter.use(authenticate, attachScope, authorize(PERMISSIONS.SUBMIT_DAILY_REPORTS));
reportRouter.post('/', validate(reportRequest), submit);
reportRouter.get('/today', validate(dateRequest), today);
