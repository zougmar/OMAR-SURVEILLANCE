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

function sniffedType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export function prepareImage(file) {
  if (!file) return null;
  const declared = file.mimetype === 'image/jpg' || file.mimetype === 'image/pjpeg' ? 'image/jpeg' : file.mimetype;
  const mimeType = ALLOWED_IMAGE_TYPES.includes(declared) ? declared : sniffedType(file.buffer);
  if (!mimeType) {
    throw new ApiError(400, 'Unsupported image type', ERROR_CODES.INVALID_FILE_TYPE);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ApiError(400, 'Image exceeds 5MB', ERROR_CODES.FILE_TOO_LARGE);
  }
  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const key = `${crypto.randomUUID()}.${extension}`;
  return { key, mimeType, size: file.size, buffer: file.buffer };
}

export async function saveImage(file) {
  const prepared = prepareImage(file);
  if (!prepared) return null;
  const { key } = prepared;
  const destination = path.resolve(uploadDir, key);
  if (!destination.startsWith(`${uploadDir}${path.sep}`)) {
    throw new ApiError(400, 'Invalid file path', ERROR_CODES.VALIDATION_ERROR);
  }
  try {
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(destination, prepared.buffer);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, 'Image could not be saved', ERROR_CODES.VALIDATION_ERROR);
  }
  return { key, mimeType: prepared.mimeType, size: prepared.size, data: prepared.buffer };
}

export async function deleteImage(key) {
  if (!key) return;
  try {
    await fs.unlink(resolveImagePath(key));
  } catch {
    // The previous file is already gone.
  }
}

export function resolveImagePath(key) {
  assertSafeKey(key);
  const destination = path.resolve(uploadDir, key);
  if (!destination.startsWith(`${uploadDir}${path.sep}`)) {
    throw new ApiError(400, 'Invalid file path', ERROR_CODES.VALIDATION_ERROR);
  }
  return destination;
}
