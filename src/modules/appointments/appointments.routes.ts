import { Router } from 'express';
import { appointmentController } from './appointments.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { appointmentRequestSchema, updateAppointmentStatusQuerySchema } from './appointments.validation';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);

router.post('/', requireRole(Role.FARMER, Role.ADMIN), validateRequest({ body: appointmentRequestSchema }), appointmentController.bookAppointment);
router.get('/my', requireRole(Role.FARMER, Role.ADMIN), appointmentController.getMyAppointments);
router.get('/vet', requireRole(Role.VETERINARIAN, Role.ADMIN), appointmentController.getVetSchedule);
router.get('/vet/earnings', requireRole(Role.VETERINARIAN, Role.ADMIN), appointmentController.getVetEarnings);
router.patch('/:id/status', requireRole(Role.VETERINARIAN, Role.ADMIN), validateRequest({ query: updateAppointmentStatusQuerySchema }), appointmentController.updateStatus);

export default router;
