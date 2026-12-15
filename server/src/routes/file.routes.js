import { Router } from 'express';
import { open } from '../controllers/file.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { fileRequest } from '../validators/index.js';

export const fileRouter = Router();
fileRouter.get('/:key', authenticate, attachScope, validate(fileRequest), open);
