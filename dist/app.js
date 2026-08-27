"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const env_1 = require("./config/env");
const routes_1 = __importDefault(require("./routes"));
const error_middleware_1 = require("./middleware/error.middleware");
const notFound_middleware_1 = require("./middleware/notFound.middleware");
const app = (0, express_1.default)();
// Ensure upload directories exist
const avatarUploadDir = path_1.default.resolve(process.cwd(), 'uploads', 'avatars');
if (!fs_1.default.existsSync(avatarUploadDir)) {
    fs_1.default.mkdirSync(avatarUploadDir, { recursive: true });
}
// Security headers
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin)
            return callback(null, true);
        let hostname = '';
        try {
            hostname = new URL(origin).hostname;
        }
        catch {
            hostname = '';
        }
        const isAllowed = env_1.env.CORS_ORIGINS.includes(origin) ||
            origin.startsWith('http://localhost') ||
            origin.startsWith('http://127.0.0.1') ||
            (hostname.endsWith('.vercel.app') || hostname === 'vercel.app');
        if (isAllowed) {
            return callback(null, true);
        }
        if (env_1.env.NODE_ENV === 'production') {
            return callback(new Error(`CORS origin not allowed: ${origin}`));
        }
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));
// Request parsing
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Request logging
if (env_1.env.NODE_ENV !== 'test') {
    app.use((0, morgan_1.default)('dev'));
}
// Static uploads serving (for avatars and disease scans)
app.use('/uploads', express_1.default.static(path_1.default.resolve(process.cwd(), 'uploads')));
// Swagger / OpenAPI documentation
const openApiDoc = {
    openapi: '3.0.3',
    info: {
        title: 'AgriVerse API',
        version: '1.0.0',
        description: 'Node.js/TypeScript backend for the AgriVerse agricultural platform',
    },
    servers: [
        {
            url: `http://localhost:${env_1.env.PORT}`,
            description: 'Local Development Server',
        },
    ],
    paths: {
        '/health': {
            get: {
                summary: 'Health check',
                responses: {
                    200: { description: 'Server healthy' },
                },
            },
        },
        '/actuator/health': {
            get: {
                summary: 'Actuator health check',
                responses: {
                    200: { description: 'Status UP' },
                },
            },
        },
    },
};
app.get(['/v3/api-docs', '/api-docs.json'], (_req, res) => {
    res.status(200).json(openApiDoc);
});
app.use(['/swagger-ui.html', '/api-docs'], swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(openApiDoc));
// Mount application routes
app.use('/', routes_1.default);
// 404 Handler
app.use(notFound_middleware_1.notFoundHandler);
// Central Error Handler
app.use(error_middleware_1.errorHandler);
exports.default = app;
