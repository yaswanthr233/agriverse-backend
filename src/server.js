import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';

async function bootstrap() {
  await connectDatabase();

  const port = env.PORT || 8080;
  const server = app.listen(port, () => {
    console.log(`[server] AgriVerse Node.js backend listening on port ${port}`);
    console.log(`[server] API Documentation: http://localhost:${port}/swagger-ui.html`);
    console.log(`[server] Health Endpoint:  http://localhost:${port}/health`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}. Closing gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      console.log('[server] Closed gracefully.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
