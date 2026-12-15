import http from 'http';
import { createApp } from './app.js';
import { assertRuntimeEnv, env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { initSocket } from './sockets/index.js';
import { logger } from './utils/logger.js';

const app = createApp();
const server = http.createServer(app);
initSocket(server);

async function shutdown(signal) {
  logger.info(`Received ${signal}. Closing the API.`);
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => {
  shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  shutdown('SIGTERM');
});

try {
  assertRuntimeEnv();
  await connectDb();
  server.listen(env.port, '0.0.0.0', () => {
    logger.info(`OMAR SURVEILLANCE API listening on http://0.0.0.0:${env.port}`);
  });
} catch (error) {
  logger.error(error.message);
  process.exit(1);
}
