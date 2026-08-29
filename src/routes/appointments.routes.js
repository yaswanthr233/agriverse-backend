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
  animalDescription: z.string().optional().nullable(),
  scheduledAt: z.string().min(1, 'Scheduled date/time is required'),
  notes: z.string().optional().nullable(),
  locationLatitude: z.union([z.number(), z.string().transform(Number)]).optional().nullable(),
  locationLongitude: z.union([z.number(), z.string().transform(Number)]).optional().nullable(),
  locationAddress: z.string().optional().nullable(),
  location_latitude: z.union([z.number(), z.string().transform(Number)]).optional().nullable(),
  location_longitude: z.union([z.number(), z.string().transform(Number)]).optional().nullable(),
  location_address: z.string().optional().nullable(),
});

// Farmer books an appointment
router.post(
  '/',
  authenticate,
  requireRole(Role.FARMER),
  validateRequest({ body: bookSchema }),
  (req, res, next) => appointmentController.bookAppointment(req, res, next)
);

// Farmer retrieves their booked appointments
router.get(
  '/my',
  authenticate,
  requireRole(Role.FARMER),
  (req, res, next) => appointmentController.getMyAppointments(req, res, next)
);

// Veterinarian retrieves their scheduled appointments
router.get(
  '/vet',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.getVetSchedule(req, res, next)
);

router.get(
  '/vet/schedule',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.getVetSchedule(req, res, next)
);

router.get(
  '/veterinarian/my',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.getVetSchedule(req, res, next)
);

// Veterinarian retrieves their practice earnings
router.get(
  '/vet/earnings',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.getVetEarnings(req, res, next)
);

router.get(
  '/veterinarian/earnings',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.getVetEarnings(req, res, next)
);

// Retrieve single appointment
router.get(
  '/:id',
  authenticate,
  (req, res, next) => appointmentController.getAppointmentById(req, res, next)
);

// Veterinarian updates appointment status
router.patch(
  '/:id/status',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.updateStatus(req, res, next)
);

router.put(
  '/:id/status',
  authenticate,
  requireRole(Role.VETERINARIAN),
  (req, res, next) => appointmentController.updateStatus(req, res, next)
);

// Farmer or Vet cancels appointment
router.post(
  '/:id/cancel',
  authenticate,
  (req, res, next) => appointmentController.cancelAppointment(req, res, next)
);

router.patch(
  '/:id/cancel',
  authenticate,
  (req, res, next) => appointmentController.cancelAppointment(req, res, next)
);

router.put(
  '/:id/cancel',
  authenticate,
  (req, res, next) => appointmentController.cancelAppointment(req, res, next)
);

export default router;
