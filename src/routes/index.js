import { Router } from 'express';
import authRoutes from './auth.routes.js';
import adminRoutes from './admin.routes.js';
import aiRoutes from './ai.routes.js';
import analyticsRoutes from './analytics.routes.js';
import appointmentsRoutes from './appointments.routes.js';
import cropsRoutes from './crops.routes.js';
import deliveryRoutes from './delivery.routes.js';
import expensesRoutes from './expenses.routes.js';
import farmsRoutes from './farms.routes.js';
import livestockRoutes from './livestock.routes.js';
import marketRoutes from './market.routes.js';
import notificationsRoutes from './notifications.routes.js';
import ordersRoutes from './orders.routes.js';
import paymentsRoutes from './payments.routes.js';
import productsRoutes from './products.routes.js';
import schemesRoutes from './schemes.routes.js';
import schemesAdminRoutes from './schemes.admin.routes.js';
import searchRoutes from './search.routes.js';
import vetsRoutes from './vets.routes.js';
import weatherRoutes from './weather.routes.js';
import usersRoutes from './users.routes.js';
import uploadsRoutes from './uploads.routes.js';
import settingsRoutes from './settings.routes.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const router = Router();

// Health Check Endpoints
const healthHandler = (_req, res) => {
  res.status(200).json(
    ApiResponse.success(
      {
        status: 'UP',
        service: 'agriverse-backend',
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
      },
      'AgriVerse Backend Service is Healthy'
    )
  );
};

router.get('/health', healthHandler);
router.get('/actuator/health', healthHandler);

// Mount Auth routes at both /auth and /api/auth for full frontend compatibility
router.use('/auth', authRoutes);
router.use('/api/auth', authRoutes);

// Mount Domain API routes under /api
router.use('/api/users', usersRoutes);
router.use('/api/farms', farmsRoutes);
router.use('/api/crops', cropsRoutes);
router.use('/api/livestock', livestockRoutes);
router.use('/api/products', productsRoutes);
router.use('/api/orders', ordersRoutes);
router.use('/api/delivery', deliveryRoutes);
router.use('/api/expenses', expensesRoutes);
router.use('/api/appointments', appointmentsRoutes);
router.use('/api/vets', vetsRoutes);
router.use('/api/veterinarians', vetsRoutes);
router.use('/api/schemes', schemesRoutes);
router.use('/api/admin/schemes', schemesAdminRoutes);
router.use('/api/market-prices', marketRoutes);
router.use('/api/weather', weatherRoutes);
router.use('/api/farmer/analytics', analyticsRoutes);
router.use('/api/notifications', notificationsRoutes);
router.use('/api/settings', settingsRoutes);
router.use('/api/users/preferences', settingsRoutes);
router.use('/api/search', searchRoutes);
router.use('/api/payments', paymentsRoutes);
router.use('/api/admin', adminRoutes);
router.use('/api/ai', aiRoutes);
router.use('/api/uploads', uploadsRoutes);

export default router;
