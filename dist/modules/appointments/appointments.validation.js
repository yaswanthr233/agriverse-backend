"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateAppointmentStatusQuerySchema = exports.appointmentRequestSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("../../common/constants");
exports.appointmentRequestSchema = zod_1.z.object({
    vetId: zod_1.z.number().int().positive('Vet ID is required'),
    animalDescription: zod_1.z.string().optional(),
    scheduledAt: zod_1.z.string().min(1, 'Appointment date/time is required'),
    notes: zod_1.z.string().optional(),
});
exports.updateAppointmentStatusQuerySchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(constants_1.AppointmentStatus, { errorMap: () => ({ message: 'Invalid appointment status' }) }),
    vetNotes: zod_1.z.string().optional(),
});
