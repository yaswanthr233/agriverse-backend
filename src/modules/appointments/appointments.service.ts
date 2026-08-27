import { prisma } from '../../config/database';
import { BadRequestError, ForbiddenError, ResourceNotFoundError } from '../../common/errors';
import { AppointmentStatus, PRICING, Role } from '../../common/constants';

const ALLOWED_APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  [AppointmentStatus.PENDING]: [AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED],
  [AppointmentStatus.CONFIRMED]: [AppointmentStatus.IN_PROGRESS, AppointmentStatus.CANCELLED],
  [AppointmentStatus.IN_PROGRESS]: [AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED],
  [AppointmentStatus.COMPLETED]: [],
  [AppointmentStatus.CANCELLED]: [],
};

export class AppointmentService {
  async bookAppointment(farmerId: bigint, data: {
    vetId: number;
    animalDescription?: string;
    scheduledAt: string;
    notes?: string;
  }) {
    const farmer = await prisma.user.findUnique({ where: { id: farmerId } });
    if (!farmer) throw new ResourceNotFoundError('Farmer not found');

    const vet = await prisma.user.findUnique({ where: { id: BigInt(data.vetId) } });
    if (!vet) {
      throw new ResourceNotFoundError(`Vet not found with ID: ${data.vetId}`);
    }

    if (vet.role !== Role.VETERINARIAN) {
      throw new BadRequestError('Selected user is not a veterinarian');
    }

    const scheduledDate = new Date(data.scheduledAt);
    if (isNaN(scheduledDate.getTime())) {
      throw new BadRequestError('Invalid scheduled date/time format');
    }

    const appt = await prisma.appointment.create({
      data: {
        farmerId,
        vetId: vet.id,
        animalDescription: data.animalDescription?.trim() || null,
        scheduledAt: scheduledDate,
        status: AppointmentStatus.PENDING,
        notes: data.notes?.trim() || null,
      },
      include: {
        farmer: true,
        vet: true,
      },
    });

    return this.mapAppointment(appt);
  }

  async getMyAppointments(farmerId: bigint) {
    const list = await prisma.appointment.findMany({
      where: { farmerId },
      include: {
        farmer: true,
        vet: true,
      },
      orderBy: { scheduledAt: 'desc' },
    });

    return list.map(this.mapAppointment);
  }

  async getVetSchedule(vetId: bigint) {
    const list = await prisma.appointment.findMany({
      where: { vetId },
      include: {
        farmer: true,
        vet: true,
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return list.map(this.mapAppointment);
  }

  async getVetEarnings(vetId: bigint) {
    const completed = await prisma.appointment.findMany({
      where: {
        vetId,
        status: AppointmentStatus.COMPLETED,
      },
      include: { farmer: true },
      orderBy: { scheduledAt: 'asc' },
    });

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let totalEarnings = 0;
    let thisMonthEarnings = 0;

    const monthsMap: Record<string, number> = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (const m of monthNames) {
      monthsMap[m] = 0;
    }

    for (const a of completed) {
      totalEarnings += PRICING.VET_VISIT_FEE;
      if (a.scheduledAt >= monthStart) {
        thisMonthEarnings += PRICING.VET_VISIT_FEE;
      }
      const monthName = monthNames[a.scheduledAt.getMonth()];
      if (monthName) {
        monthsMap[monthName] += PRICING.VET_VISIT_FEE;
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
        amount: PRICING.VET_VISIT_FEE,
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

  async updateStatus(vetId: bigint, id: bigint, newStatus: AppointmentStatus, vetNotes?: string) {
    const appt = await prisma.appointment.findUnique({
      where: { id },
      include: { farmer: true, vet: true },
    });

    if (!appt || appt.vetId !== vetId) {
      throw new ResourceNotFoundError('Appointment not found or access denied');
    }

    const currentStatus = appt.status as AppointmentStatus;
    if (currentStatus !== newStatus) {
      const allowed = ALLOWED_APPOINTMENT_TRANSITIONS[currentStatus] || [];
      if (!allowed.includes(newStatus)) {
        throw new BadRequestError(`Cannot transition appointment from ${currentStatus} to ${newStatus}`);
      }
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        status: newStatus,
        vetNotes: vetNotes !== undefined ? vetNotes : appt.vetNotes,
      },
      include: { farmer: true, vet: true },
    });

    return this.mapAppointment(updated);
  }

  private mapAppointment(a: any) {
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

export const appointmentService = new AppointmentService();
