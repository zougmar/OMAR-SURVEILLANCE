import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let connection;

export function connectDb() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!connection) {
    mongoose.set('strictQuery', true);
    connection = mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 10000,
      autoIndex: env.nodeEnv !== 'production',
    }).then(() => {
      logger.info('Connected to MongoDB');
    }).catch((error) => {
      connection = null;
      throw error;
    });
  }
  return connection;
}

export async function disconnectDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
