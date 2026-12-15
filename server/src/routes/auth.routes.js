import { Router } from 'express';
import { forgotPassword, login, logout, me, refresh, resetPassword } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { forgotRequest, loginRequest, refreshRequest, resetRequest } from '../validators/index.js';

export const authRouter = Router();
authRouter.use(authLimiter);
authRouter.post('/login', validate(loginRequest), login);
authRouter.post('/logout', logout);
authRouter.post('/refresh', validate(refreshRequest), refresh);
authRouter.post('/forgot-password', validate(forgotRequest), forgotPassword);
authRouter.post('/reset-password', validate(resetRequest), resetPassword);
authRouter.get('/me', authenticate, me);
