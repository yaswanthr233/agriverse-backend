import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import farmRoutes from '../modules/farms/farms.routes';
import cropRoutes from '../modules/crops/crops.routes';
import livestockRoutes from '../modules/livestock/livestock.routes';
import productRoutes from '../modules/products/products.routes';
import orderRoutes from '../modules/orders/orders.routes';
import deliveryRoutes from '../modules/delivery/delivery.routes';
import expenseRoutes from '../modules/expenses/expenses.routes';
import appointmentRoutes from '../modules/appointments/appointments.routes';
import vetRoutes from '../modules/vets/vets.routes';
import schemeRoutes from '../modules/schemes/schemes.routes';
import adminSchemeRoutes from '../modules/schemes/schemes.admin.routes';
import marketRoutes from '../modules/market/market.routes';
import weatherRoutes from '../modules/weather/weather.routes';
import analyticsRoutes from '../modules/analytics/analytics.routes';
import notificationRoutes from '../modules/notifications/notifications.routes';
import searchRoutes from '../modules/search/search.routes';
import paymentRoutes from '../modules/payments/payments.routes';
import adminRoutes from '../modules/admin/admin.routes';
import aiRoutes from '../modules/ai/ai.routes';
import { prisma } from '../config/database';
import { ApiResponse } from '../common/ApiResponse';

const router = Router();

// Health Check Endpoints
router.get(['/health', '/actuator/health'], async (_req, res) => {
  let dbStatus = 'UP';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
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
router.use(['/auth', '/api/auth'], authRoutes);

// Application Domain Endpoints
router.use('/api/farms', farmRoutes);
router.use('/api/crops', cropRoutes);
router.use('/api/livestock', livestockRoutes);
router.use('/api/products', productRoutes);
router.use('/api/orders', orderRoutes);
router.use('/api/delivery', deliveryRoutes);
router.use('/api/expenses', expenseRoutes);
router.use('/api/appointments', appointmentRoutes);
router.use('/api/vets', vetRoutes);
router.use('/api/schemes', schemeRoutes);
router.use('/api/admin/schemes', adminSchemeRoutes);
router.use('/api/market-prices', marketRoutes);
router.use('/api/weather', weatherRoutes);
router.use('/api/farmer/analytics', analyticsRoutes);
router.use('/api/notifications', notificationRoutes);
router.use('/api/search', searchRoutes);
router.use('/api/payments', paymentRoutes);
router.use('/api/admin', adminRoutes);
router.use('/api/ai', aiRoutes);

export default router;
