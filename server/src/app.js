import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { API_PREFIX } from '@omar/shared';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { apiRouter } from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (!env.isTest) {
    app.use((req, res, next) => {
      connectDb().then(() => next(), next);
    });
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  }
  app.use(apiLimiter);
  app.use(API_PREFIX, apiRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
