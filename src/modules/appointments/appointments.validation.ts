import { z } from 'zod';
import { AppointmentStatus } from '../../common/constants';

export const appointmentRequestSchema = z.object({
  vetId: z.number().int().positive('Vet ID is required'),
  animalDescription: z.string().optional(),
  scheduledAt: z.string().min(1, 'Appointment date/time is required'),
  notes: z.string().optional(),
});

export const updateAppointmentStatusQuerySchema = z.object({
  status: z.nativeEnum(AppointmentStatus, { errorMap: () => ({ message: 'Invalid appointment status' }) }),
  vetNotes: z.string().optional(),
});
