"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentService = exports.AppointmentService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
const constants_1 = require("../../common/constants");
const ALLOWED_APPOINTMENT_TRANSITIONS = {
    [constants_1.AppointmentStatus.PENDING]: [constants_1.AppointmentStatus.CONFIRMED, constants_1.AppointmentStatus.CANCELLED],
    [constants_1.AppointmentStatus.CONFIRMED]: [constants_1.AppointmentStatus.IN_PROGRESS, constants_1.AppointmentStatus.CANCELLED],
    [constants_1.AppointmentStatus.IN_PROGRESS]: [constants_1.AppointmentStatus.COMPLETED, constants_1.AppointmentStatus.CANCELLED],
    [constants_1.AppointmentStatus.COMPLETED]: [],
    [constants_1.AppointmentStatus.CANCELLED]: [],
};
class AppointmentService {
    async bookAppointment(farmerId, data) {
        const farmer = await database_1.prisma.user.findUnique({ where: { id: farmerId } });
        if (!farmer)
            throw new errors_1.ResourceNotFoundError('Farmer not found');
        const vet = await database_1.prisma.user.findUnique({ where: { id: BigInt(data.vetId) } });
        if (!vet) {
            throw new errors_1.ResourceNotFoundError(`Vet not found with ID: ${data.vetId}`);
        }
        if (vet.role !== constants_1.Role.VETERINARIAN) {
            throw new errors_1.BadRequestError('Selected user is not a veterinarian');
        }
        const scheduledDate = new Date(data.scheduledAt);
        if (isNaN(scheduledDate.getTime())) {
            throw new errors_1.BadRequestError('Invalid scheduled date/time format');
        }
        const appt = await database_1.prisma.appointment.create({
            data: {
                farmerId,
                vetId: vet.id,
                animalDescription: data.animalDescription?.trim() || null,
                scheduledAt: scheduledDate,
                status: constants_1.AppointmentStatus.PENDING,
                notes: data.notes?.trim() || null,
            },
            include: {
                farmer: true,
                vet: true,
            },
        });
        return this.mapAppointment(appt);
    }
    async getMyAppointments(farmerId) {
        const list = await database_1.prisma.appointment.findMany({
            where: { farmerId },
            include: {
                farmer: true,
                vet: true,
            },
            orderBy: { scheduledAt: 'desc' },
        });
        return list.map(this.mapAppointment);
    }
    async getVetSchedule(vetId) {
        const list = await database_1.prisma.appointment.findMany({
            where: { vetId },
            include: {
                farmer: true,
                vet: true,
            },
            orderBy: { scheduledAt: 'asc' },
        });
        return list.map(this.mapAppointment);
    }
    async getVetEarnings(vetId) {
        const completed = await database_1.prisma.appointment.findMany({
            where: {
                vetId,
                status: constants_1.AppointmentStatus.COMPLETED,
            },
            include: { farmer: true },
            orderBy: { scheduledAt: 'asc' },
        });
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        let totalEarnings = 0;
        let thisMonthEarnings = 0;
        const monthsMap = {};
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        for (const m of monthNames) {
            monthsMap[m] = 0;
        }
        for (const a of completed) {
            totalEarnings += constants_1.PRICING.VET_VISIT_FEE;
            if (a.scheduledAt >= monthStart) {
                thisMonthEarnings += constants_1.PRICING.VET_VISIT_FEE;
            }
            const monthName = monthNames[a.scheduledAt.getMonth()];
            if (monthName) {
                monthsMap[monthName] += constants_1.PRICING.VET_VISIT_FEE;
            }
        }
        const monthlyBreakdown = Object.entries(monthsMap).map(([month, earnings]) => ({
            month,
            earnings,
        }));
        const recentTransactions = completed
            .slice()
            .sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime())
            .slice(0, 10)
            .map((a) => ({
            appointmentId: a.id,
            farmerName: a.farmer.fullName,
            animal: a.animalDescription,
            amount: constants_1.PRICING.VET_VISIT_FEE,
            completedAt: a.scheduledAt,
        }));
        return {
            totalEarnings,
            thisMonthEarnings,
            completedVisits: completed.length,
            monthlyBreakdown,
            recentTransactions,
        };
    }
    async updateStatus(vetId, id, newStatus, vetNotes) {
        const appt = await database_1.prisma.appointment.findUnique({
            where: { id },
            include: { farmer: true, vet: true },
        });
        if (!appt || appt.vetId !== vetId) {
            throw new errors_1.ResourceNotFoundError('Appointment not found or access denied');
        }
        const currentStatus = appt.status;
        if (currentStatus !== newStatus) {
            const allowed = ALLOWED_APPOINTMENT_TRANSITIONS[currentStatus] || [];
            if (!allowed.includes(newStatus)) {
                throw new errors_1.BadRequestError(`Cannot transition appointment from ${currentStatus} to ${newStatus}`);
            }
        }
        const updated = await database_1.prisma.appointment.update({
            where: { id },
            data: {
                status: newStatus,
                vetNotes: vetNotes !== undefined ? vetNotes : appt.vetNotes,
            },
            include: { farmer: true, vet: true },
        });
        return this.mapAppointment(updated);
    }
    mapAppointment(a) {
        return {
            id: a.id,
            farmerName: a.farmer?.fullName || null,
            farmerEmail: a.farmer?.email || null,
            vetName: a.vet?.fullName || null,
            vetEmail: a.vet?.email || null,
            animalDescription: a.animalDescription,
            scheduledAt: a.scheduledAt,
            status: a.status,
            notes: a.notes,
            vetNotes: a.vetNotes,
            createdAt: a.createdAt,
            updatedAt: a.updatedAt,
        };
    }
}
exports.AppointmentService = AppointmentService;
exports.appointmentService = new AppointmentService();
