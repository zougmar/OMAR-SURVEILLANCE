import { Router } from 'express';
import { changePassword, removePhoto, updateMe, updatePhoto } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { passwordRequest, preferencesRequest } from '../validators/index.js';

export const userRouter = Router();
userRouter.use(authenticate);
userRouter.patch('/me', validate(preferencesRequest), updateMe);
userRouter.post('/me/photo', uploadImage.single('photo'), updatePhoto);
userRouter.delete('/me/photo', removePhoto);
userRouter.patch('/me/password', validate(passwordRequest), changePassword);
