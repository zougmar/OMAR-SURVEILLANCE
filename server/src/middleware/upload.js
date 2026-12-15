import multer from 'multer';
import { ALLOWED_IMAGE_TYPES, ERROR_CODES, MAX_IMAGE_BYTES } from '@omar/shared';
import { ApiError } from '../utils/ApiError.js';

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter(_req, file, callback) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      callback(new ApiError(400, 'Unsupported image type', ERROR_CODES.INVALID_FILE_TYPE));
      return;
    }
    callback(null, true);
  },
});
