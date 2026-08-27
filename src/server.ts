import app from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';

async function bootstrap() {
  await connectDatabase();

  const server = app.listen(env.PORT, () => {
    console.log(`[server] AgriVerse Node.js backend listening on http://localhost:${env.PORT}`);
    console.log(`[server] API Documentation: http://localhost:${env.PORT}/swagger-ui.html`);
    console.log(`[server] Health Endpoint:  http://localhost:${env.PORT}/health`);
  });

  const shutdown = async (signal: string) => {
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
