import http from 'node:http';

import { app } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { initSocket } from './socket/index.js';

async function bootstrap() {
  await connectDatabase();

  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[server] Urban Bites API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down gracefully`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  ['SIGINT', 'SIGTERM'].forEach((signal) => {
    process.on(signal, () => {
      shutdown(signal);
    });
  });
}

bootstrap().catch((error) => {
  console.error('[server] failed to start:', error.message);
  process.exit(1);
});
