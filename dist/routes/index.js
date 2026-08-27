"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_routes_1 = __importDefault(require("../modules/auth/auth.routes"));
const farms_routes_1 = __importDefault(require("../modules/farms/farms.routes"));
const crops_routes_1 = __importDefault(require("../modules/crops/crops.routes"));
const livestock_routes_1 = __importDefault(require("../modules/livestock/livestock.routes"));
const products_routes_1 = __importDefault(require("../modules/products/products.routes"));
const orders_routes_1 = __importDefault(require("../modules/orders/orders.routes"));
const delivery_routes_1 = __importDefault(require("../modules/delivery/delivery.routes"));
const expenses_routes_1 = __importDefault(require("../modules/expenses/expenses.routes"));
const appointments_routes_1 = __importDefault(require("../modules/appointments/appointments.routes"));
const vets_routes_1 = __importDefault(require("../modules/vets/vets.routes"));
const schemes_routes_1 = __importDefault(require("../modules/schemes/schemes.routes"));
const schemes_admin_routes_1 = __importDefault(require("../modules/schemes/schemes.admin.routes"));
const market_routes_1 = __importDefault(require("../modules/market/market.routes"));
const weather_routes_1 = __importDefault(require("../modules/weather/weather.routes"));
const analytics_routes_1 = __importDefault(require("../modules/analytics/analytics.routes"));
const notifications_routes_1 = __importDefault(require("../modules/notifications/notifications.routes"));
const search_routes_1 = __importDefault(require("../modules/search/search.routes"));
const payments_routes_1 = __importDefault(require("../modules/payments/payments.routes"));
const admin_routes_1 = __importDefault(require("../modules/admin/admin.routes"));
const ai_routes_1 = __importDefault(require("../modules/ai/ai.routes"));
const database_1 = require("../config/database");
const router = (0, express_1.Router)();
// Health Check Endpoints
router.get(['/health', '/actuator/health'], async (_req, res) => {
    let dbStatus = 'UP';
    try {
        await database_1.prisma.$queryRaw `SELECT 1`;
    }
    catch {
        dbStatus = 'DOWN';
    }
    const isHealthy = dbStatus === 'UP';
    res.status(isHealthy ? 200 : 503).json({
        status: isHealthy ? 'UP' : 'DOWN',
        components: {
            db: {
                status: dbStatus,
                details: { database: 'PostgreSQL' },
            },
            diskSpace: { status: 'UP' },
            ping: { status: 'UP' },
        },
        message: isHealthy ? 'AgriVerse Node.js backend is healthy' : 'Database connection is unhealthy',
        timestamp: new Date().toISOString(),
    });
});
// Authentication (mounted at both /auth and /api/auth)
router.use(['/auth', '/api/auth'], auth_routes_1.default);
// Application Domain Endpoints
router.use('/api/farms', farms_routes_1.default);
router.use('/api/crops', crops_routes_1.default);
router.use('/api/livestock', livestock_routes_1.default);
router.use('/api/products', products_routes_1.default);
router.use('/api/orders', orders_routes_1.default);
router.use('/api/delivery', delivery_routes_1.default);
router.use('/api/expenses', expenses_routes_1.default);
router.use('/api/appointments', appointments_routes_1.default);
router.use('/api/vets', vets_routes_1.default);
router.use('/api/schemes', schemes_routes_1.default);
router.use('/api/admin/schemes', schemes_admin_routes_1.default);
router.use('/api/market-prices', market_routes_1.default);
router.use('/api/weather', weather_routes_1.default);
router.use('/api/farmer/analytics', analytics_routes_1.default);
router.use('/api/notifications', notifications_routes_1.default);
router.use('/api/search', search_routes_1.default);
router.use('/api/payments', payments_routes_1.default);
router.use('/api/admin', admin_routes_1.default);
router.use('/api/ai', ai_routes_1.default);
exports.default = router;
