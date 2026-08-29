import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler } from './middleware/error.middleware.js';
import { notFoundHandler } from './middleware/notFound.middleware.js';

const app = express();

// Ensure upload directories exist
const avatarUploadDir = path.resolve(process.cwd(), 'uploads', 'avatars');
if (!fs.existsSync(avatarUploadDir)) {
  fs.mkdirSync(avatarUploadDir, { recursive: true });
}
const imagesUploadDir = path.resolve(process.cwd(), 'uploads', 'images');
if (!fs.existsSync(imagesUploadDir)) {
  fs.mkdirSync(imagesUploadDir, { recursive: true });
}

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration supporting localhost, Vercel frontend, and environment origins
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      let hostname = '';
      try {
        hostname = new URL(origin).hostname;
      } catch {
        hostname = '';
      }
      const isAllowed =
        env.CORS_ORIGINS.includes(origin) ||
        origin.startsWith('http://localhost') ||
        origin.startsWith('http://127.0.0.1') ||
        (hostname.endsWith('.vercel.app') || hostname === 'vercel.app');

      if (isAllowed) {
        return callback(null, true);
      }
      if (env.NODE_ENV === 'production') {
        return callback(new Error(`CORS origin not allowed: ${origin}`));
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Request parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Static uploads serving (for avatars and disease scans)
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Swagger / OpenAPI documentation
const openApiDoc = {
  openapi: '3.0.3',
  info: {
    title: 'AgriVerse API',
    version: '1.0.0',
    description: 'Node.js/JavaScript ES Modules backend for AgriVerse agricultural platform',
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}`,
      description: 'Server',
    },
  ],
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        responses: { 200: { description: 'Server healthy' } },
      },
    },
    '/actuator/health': {
      get: {
        summary: 'Actuator health check',
        responses: { 200: { description: 'Status UP' } },
      },
    },
  },
};

app.get(['/v3/api-docs', '/api-docs.json'], (_req, res) => {
  res.status(200).json(openApiDoc);
});

app.use(['/swagger-ui.html', '/api-docs'], swaggerUi.serve, swaggerUi.setup(openApiDoc));

// Mount application routes
app.use('/', routes);

// 404 Handler
app.use(notFoundHandler);

// Central Error Handler
app.use(errorHandler);

export default app;
