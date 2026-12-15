import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALLOWED_IMAGE_TYPES, ERROR_CODES, MAX_IMAGE_BYTES } from '@omar/shared';
import { ApiError } from '../utils/ApiError.js';

const uploadDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');

export function assertSafeKey(key) {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(key || '')) {
    throw new ApiError(400, 'Invalid file key', ERROR_CODES.VALIDATION_ERROR);
  }
}

export async function saveImage(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    throw new ApiError(400, 'Unsupported image type', ERROR_CODES.INVALID_FILE_TYPE);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ApiError(400, 'Image exceeds 5MB', ERROR_CODES.FILE_TOO_LARGE);
  }
  const extension = file.mimetype === 'image/png' ? 'png' : file.mimetype === 'image/webp' ? 'webp' : 'jpg';
  const key = `${crypto.randomUUID()}.${extension}`;
  await fs.mkdir(uploadDir, { recursive: true });
  const destination = path.resolve(uploadDir, key);
  if (!destination.startsWith(`${uploadDir}${path.sep}`)) {
    throw new ApiError(400, 'Invalid file path', ERROR_CODES.VALIDATION_ERROR);
  }
  await fs.writeFile(destination, file.buffer);
  return { key, mimeType: file.mimetype, size: file.size };
}

export function resolveImagePath(key) {
  assertSafeKey(key);
  const destination = path.resolve(uploadDir, key);
  if (!destination.startsWith(`${uploadDir}${path.sep}`)) {
    throw new ApiError(400, 'Invalid file path', ERROR_CODES.VALIDATION_ERROR);
  }
  return destination;
}
