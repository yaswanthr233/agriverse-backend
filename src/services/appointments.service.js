import { prisma } from '../config/database.js';
import { BadRequestError, ResourceNotFoundError, ForbiddenError, DuplicateResourceError } from '../utils/errors.js';
import { AppointmentStatus, PRICING, Role } from '../utils/constants.js';
import {
  sendAppointmentBookedToVetEmail,
  sendAppointmentBookedToFarmerEmail,
  sendAppointmentConfirmedEmail,
  sendAppointmentCancelledByDoctorEmail,
  sendAppointmentCancelledByFarmerEmail,
  sendAppointmentCompletedEmail,
  getGoogleMapsUrl,
} from './email.service.js';

const ALLOWED_APPOINTMENT_TRANSITIONS = {
  [AppointmentStatus.PENDING]: [AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED],
  [AppointmentStatus.CONFIRMED]: [AppointmentStatus.IN_PROGRESS, AppointmentStatus.CANCELLED],
  [AppointmentStatus.IN_PROGRESS]: [AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED],
  [AppointmentStatus.COMPLETED]: [],
  [AppointmentStatus.CANCELLED]: [],
};

export class AppointmentService {
  /**
   * Farmer books an appointment with a verified Veterinarian including exact visit location.
   */
  async bookAppointment(farmerId, data) {
    const farmer = await prisma.user.findUnique({ where: { id: farmerId } });
    if (!farmer || farmer.deletedAt || !farmer.isActive) {
      throw new ResourceNotFoundError('Farmer user account not found or inactive');
    }

    const vetIdBigInt = BigInt(data.vetId);
    const vet = await prisma.user.findUnique({ where: { id: vetIdBigInt } });
    if (!vet || vet.deletedAt || !vet.isActive) {
      throw new ResourceNotFoundError(`Veterinarian not found with ID: ${data.vetId}`);
    }

    if (vet.role !== Role.VETERINARIAN && String(vet.role).toLowerCase() !== 'veterinarian') {
      throw new BadRequestError('Selected user is not a registered veterinarian');
    }

    const scheduledDate = new Date(data.scheduledAt);
    if (isNaN(scheduledDate.getTime())) {
      throw new BadRequestError('Invalid scheduled date/time format');
    }

    if (scheduledDate.getTime() < Date.now() - 60000) {
      throw new BadRequestError('Appointment must be scheduled for a future date and time');
    }

    // Process and validate visit location coordinates if supplied
    const rawLat = data.locationLatitude !== undefined ? data.locationLatitude : data.location_latitude;
    const rawLng = data.locationLongitude !== undefined ? data.locationLongitude : data.location_longitude;
    const rawAddress = data.locationAddress !== undefined ? data.locationAddress : data.location_address;

    let latitude = null;
    let longitude = null;
    let address = rawAddress ? String(rawAddress).trim() : null;

    if (rawLat !== undefined && rawLat !== null && rawLat !== '') {
      latitude = Number(rawLat);
      if (isNaN(latitude) || latitude < -90 || latitude > 90) {
        throw new BadRequestError('Invalid location latitude. Must be a valid coordinate between -90 and 90 degrees.');
      }
    }

    if (rawLng !== undefined && rawLng !== null && rawLng !== '') {
      longitude = Number(rawLng);
      if (isNaN(longitude) || longitude < -180 || longitude > 180) {
        throw new BadRequestError('Invalid location longitude. Must be a valid coordinate between -180 and 180 degrees.');
      }
    }

    // Check for overlapping/conflicting appointments for the same veterinarian within the same time window
    const conflicting = await prisma.appointment.findFirst({
      where: {
        vetId: vet.id,
        scheduledAt: scheduledDate,
        status: { in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED, AppointmentStatus.IN_PROGRESS] },
      },
    });

    if (conflicting) {
      throw new DuplicateResourceError('This veterinarian already has a consultation scheduled at the selected time. Please select another time slot.');
    }

    const appt = await prisma.appointment.create({
      data: {
        farmerId,
        vetId: vet.id,
        animalDescription: data.animalDescription?.trim() || null,
        scheduledAt: scheduledDate,
        status: AppointmentStatus.PENDING,
        notes: data.notes?.trim() || null,
        locationLatitude: latitude,
        locationLongitude: longitude,
        locationAddress: address,
      },
      include: {
        farmer: true,
        vet: true,
      },
    });

    // Asynchronously dispatch personalized transactional emails to Veterinarian and Farmer
    try {
      void sendAppointmentBookedToVetEmail({
        vetEmail: vet.email,
        vetName: vet.fullName,
        farmerName: farmer.fullName,
        farmerEmail: farmer.email,
        farmerPhone: farmer.phone,
        animalDescription: appt.animalDescription,
        scheduledAt: appt.scheduledAt,
        notes: appt.notes,
        appointmentId: Number(appt.id),
        locationAddress: appt.locationAddress,
        locationLatitude: appt.locationLatitude,
        locationLongitude: appt.locationLongitude,
      });

      void sendAppointmentBookedToFarmerEmail({
        farmerEmail: farmer.email,
        farmerName: farmer.fullName,
        vetName: vet.fullName,
        animalDescription: appt.animalDescription,
        scheduledAt: appt.scheduledAt,
        appointmentId: Number(appt.id),
        locationAddress: appt.locationAddress,
        locationLatitude: appt.locationLatitude,
        locationLongitude: appt.locationLongitude,
      });
    } catch (e) {
      console.warn('[appointments] Non-critical email dispatch failure:', e.message);
    }

    return this.mapAppointment(appt);
  }

  /**
   * Farmer queries their own appointments
   */
  async getMyAppointments(farmerId) {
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

  /**
   * Veterinarian queries their consultation schedule
   */
  async getVetSchedule(vetId) {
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

  /**
   * Computes earnings and settled consultations for the logged-in Veterinarian
   */
  async getVetEarnings(vetId) {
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

    const monthsMap = {};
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
        appointmentId: Number(a.id),
        farmerName: a.farmer.fullName,
        animal: a.animalDescription || 'Livestock Consultation',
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

  /**
   * Retrieves single appointment ensuring user authorization
   */
  async getAppointmentById(userId, userRole, id) {
    const appt = await prisma.appointment.findUnique({
      where: { id: BigInt(id) },
      include: { farmer: true, vet: true },
    });

    if (!appt) {
      throw new ResourceNotFoundError(`Appointment #${id} not found`);
    }

    if (userRole !== Role.ADMIN && appt.farmerId !== userId && appt.vetId !== userId) {
      throw new ForbiddenError('You are not authorized to access this appointment');
    }

    return this.mapAppointment(appt);
  }

  /**
   * Veterinarian updates appointment status
   */
  async updateStatus(vetId, id, rawStatus, vetNotes) {
    const appt = await prisma.appointment.findUnique({
      where: { id: BigInt(id) },
      include: { farmer: true, vet: true },
    });

    if (!appt || appt.vetId !== vetId) {
      throw new ResourceNotFoundError('Appointment not found or access denied');
    }

    let newStatus = String(rawStatus || '').toUpperCase().trim();
    if (newStatus === 'ACCEPTED') newStatus = AppointmentStatus.CONFIRMED;
    if (newStatus === 'DECLINED') newStatus = AppointmentStatus.CANCELLED;

    const currentStatus = appt.status;
    if (currentStatus !== newStatus) {
      const allowed = ALLOWED_APPOINTMENT_TRANSITIONS[currentStatus] || [];
      if (!allowed.includes(newStatus)) {
        throw new BadRequestError(`Cannot transition appointment from ${currentStatus} to ${newStatus}`);
      }
    }

    const updated = await prisma.appointment.update({
      where: { id: BigInt(id) },
      data: {
        status: newStatus,
        vetNotes: vetNotes !== undefined ? vetNotes : appt.vetNotes,
      },
      include: { farmer: true, vet: true },
    });

    // Trigger personalized status update emails only when status actually changed
    if (currentStatus !== newStatus) {
      try {
        if (newStatus === AppointmentStatus.CONFIRMED) {
          void sendAppointmentConfirmedEmail({
            farmerEmail: updated.farmer.email,
            farmerName: updated.farmer.fullName,
            vetName: updated.vet.fullName,
            scheduledAt: updated.scheduledAt,
            animalDescription: updated.animalDescription,
            appointmentId: Number(updated.id),
            vetNotes: updated.vetNotes,
            locationAddress: updated.locationAddress,
            locationLatitude: updated.locationLatitude,
            locationLongitude: updated.locationLongitude,
          });
        } else if (newStatus === AppointmentStatus.CANCELLED) {
          void sendAppointmentCancelledByDoctorEmail({
            farmerEmail: updated.farmer.email,
            farmerName: updated.farmer.fullName,
            vetName: updated.vet.fullName,
            scheduledAt: updated.scheduledAt,
            appointmentId: Number(updated.id),
            reason: vetNotes || updated.vetNotes || 'Declined by Veterinarian',
          });
        } else if (newStatus === AppointmentStatus.COMPLETED) {
          void sendAppointmentCompletedEmail({
            farmerEmail: updated.farmer.email,
            farmerName: updated.farmer.fullName,
            vetName: updated.vet.fullName,
            scheduledAt: updated.scheduledAt,
            animalDescription: updated.animalDescription,
            appointmentId: Number(updated.id),
            vetNotes: updated.vetNotes,
            locationAddress: updated.locationAddress,
          });
        }
      } catch (e) {
        console.warn('[appointments] Non-critical email dispatch failure:', e.message);
      }
    }

    return this.mapAppointment(updated);
  }

  /**
   * Farmer cancels their own appointment
   */
  async cancelByFarmer(farmerId, id, reason) {
    const appt = await prisma.appointment.findUnique({
      where: { id: BigInt(id) },
      include: { farmer: true, vet: true },
    });

    if (!appt || appt.farmerId !== farmerId) {
      throw new ResourceNotFoundError('Appointment not found or access denied');
    }

    if (appt.status === AppointmentStatus.COMPLETED) {
      throw new BadRequestError('Cannot cancel an appointment that has already been completed');
    }

    if (appt.status === AppointmentStatus.CANCELLED) {
      return this.mapAppointment(appt);
    }

    const updated = await prisma.appointment.update({
      where: { id: BigInt(id) },
      data: {
        status: AppointmentStatus.CANCELLED,
        notes: reason ? `${appt.notes ? `${appt.notes} | ` : ''}Cancelled by farmer: ${reason}` : appt.notes,
      },
      include: { farmer: true, vet: true },
    });

    // Notify Veterinarian of cancellation
    try {
      void sendAppointmentCancelledByFarmerEmail({
        vetEmail: updated.vet.email,
        vetName: updated.vet.fullName,
        farmerName: updated.farmer.fullName,
        scheduledAt: updated.scheduledAt,
        appointmentId: Number(updated.id),
        reason: reason || 'Cancelled by Farmer',
      });
    } catch (e) {
      console.warn('[appointments] Non-critical email dispatch failure:', e.message);
    }

    return this.mapAppointment(updated);
  }

  mapAppointment(a) {
    const lat = a.locationLatitude != null ? Number(a.locationLatitude) : null;
    const lng = a.locationLongitude != null ? Number(a.locationLongitude) : null;
    const mapsUrl = getGoogleMapsUrl(lat, lng);

    return {
      id: Number(a.id),
      farmerId: Number(a.farmerId),
      vetId: Number(a.vetId),
      farmerName: a.farmer?.fullName || null,
      farmerEmail: a.farmer?.email || null,
      farmerPhone: a.farmer?.phone || null,
      vetName: a.vet?.fullName || null,
      vetEmail: a.vet?.email || null,
      vetPhone: a.vet?.phone || null,
      vetCity: a.vet?.city || null,
      vetState: a.vet?.state || null,
      animalDescription: a.animalDescription,
      scheduledAt: a.scheduledAt,
      status: a.status,
      notes: a.notes,
      vetNotes: a.vetNotes,
      locationLatitude: lat,
      locationLongitude: lng,
      locationAddress: a.locationAddress || null,
      googleMapsUrl: mapsUrl,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    };
  }
}

export const appointmentService = new AppointmentService();
