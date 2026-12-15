import mongoose from 'mongoose';
import { sendSuccess } from '../utils/ApiResponse.js';

export function health(_req, res) {
  sendSuccess(res, {
    status: 'ok',
    service: 'omar-surveillance-api',
    version: '1.0.0',
    time: new Date().toISOString(),
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
}
