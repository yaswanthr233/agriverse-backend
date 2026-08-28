import { Router } from 'express';
import { z } from 'zod';
import { appointmentController } from '../controllers/appointments.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const bookSchema = z.object({
  vetId: z.union([z.string(), z.number()]),
  animalDescription: z.string().optional(),
  scheduledAt: z.string().min(1, 'Scheduled date/time is required'),
  notes: z.string().optional(),
});

const statusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  vetNotes: z.string().optional(),
});

router.post(
  '/',
  authenticate,
  requireRole(Role.FARMER),
  validateRequest({ body: bookSchema }),
  (req, res, next) => appointmentController.bookAppointment(req, res, next)
);

router.get(
  '/my',
  authenticate,
  requireRole(Role.FARMER),
  (req, res, next) => appointmentController.getMyAppointments(req, res, next)
);

router.get(
  '/vet/schedule',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.getVetSchedule(req, res, next)
);

router.get(
  '/vet/earnings',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.getVetEarnings(req, res, next)
);

router.put(
  '/:id/status',
  authenticate,
  requireRole(Role.VETERINARIAN),
  validateRequest({ body: statusSchema }),
  (req, res, next) => appointmentController.updateStatus(req, res, next)
);

export default router;
