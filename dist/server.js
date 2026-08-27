"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const database_1 = require("./config/database");
async function bootstrap() {
    await (0, database_1.connectDatabase)();
    const server = app_1.default.listen(env_1.env.PORT, () => {
        console.log(`[server] AgriVerse Node.js backend listening on http://localhost:${env_1.env.PORT}`);
        console.log(`[server] API Documentation: http://localhost:${env_1.env.PORT}/swagger-ui.html`);
        console.log(`[server] Health Endpoint:  http://localhost:${env_1.env.PORT}/health`);
    });
    const shutdown = async (signal) => {
        console.log(`[server] Received ${signal}. Closing gracefully...`);
        server.close(async () => {
            await (0, database_1.disconnectDatabase)();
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
