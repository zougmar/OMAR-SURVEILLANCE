import { Router } from 'express';
import { changePassword, updateMe } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { passwordRequest, preferencesRequest } from '../validators/index.js';

export const userRouter = Router();
userRouter.use(authenticate);
userRouter.patch('/me', validate(preferencesRequest), updateMe);
userRouter.patch('/me/password', validate(passwordRequest), changePassword);
