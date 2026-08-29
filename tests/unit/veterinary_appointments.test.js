import test from 'node:test';
import assert from 'node:assert/strict';
import { appointmentService } from '../../src/services/appointments.service.js';
import { vetService } from '../../src/services/vets.service.js';
import { prisma } from '../../src/config/database.js';
import { AppointmentStatus, Role } from '../../src/utils/constants.js';

test('Veterinary Consultation, Exact Location & Appointments End-to-End Suite', async (t) => {
  let farmerUser = null;
  let vetUserA = null;
  let vetUserB = null;
  let createdAppt = null;

  t.before(async () => {
    // 1. Ensure test farmer exists
    farmerUser = await prisma.user.findFirst({
      where: { role: Role.FARMER, isActive: true },
    });
    if (!farmerUser) {
      farmerUser = await prisma.user.create({
        data: {
          fullName: 'Ramesh Patel Farmer',
          email: `test_farmer_${Date.now()}@agriverse.in`,
          phone: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
          password: 'hashedpassword',
          role: Role.FARMER,
          city: 'Vijayawada',
          state: 'Andhra Pradesh',
          isActive: true,
          isVerified: true,
        },
      });
    }

    // 2. Ensure test veterinarian A exists
    vetUserA = await prisma.user.findFirst({
      where: { role: Role.VETERINARIAN, isActive: true },
    });
    if (!vetUserA) {
      vetUserA = await prisma.user.create({
        data: {
          fullName: 'Dr. Anita Sharma',
          email: `test_vet_a_${Date.now()}@agriverse.in`,
          phone: `97${Math.floor(10000000 + Math.random() * 90000000)}`,
          password: 'hashedpassword',
          role: Role.VETERINARIAN,
          city: 'Guntur',
          state: 'Andhra Pradesh',
          isActive: true,
          isVerified: true,
        },
      });
    }

    // 3. Ensure test veterinarian B exists for user isolation checks
    vetUserB = await prisma.user.findFirst({
      where: {
        role: Role.VETERINARIAN,
        isActive: true,
        id: { not: vetUserA.id },
      },
    });
    if (!vetUserB) {
      vetUserB = await prisma.user.create({
        data: {
          fullName: 'Dr. Suresh Reddy',
          email: `test_vet_b_${Date.now()}@agriverse.in`,
          phone: `96${Math.floor(10000000 + Math.random() * 90000000)}`,
          password: 'hashedpassword',
          role: Role.VETERINARIAN,
          city: 'Vijayawada',
          state: 'Andhra Pradesh',
          isActive: true,
          isVerified: true,
        },
      });
    }
  });

  await t.test('1. Vet Directory: lists active veterinarians without exposing password hash', async () => {
    const list = await vetService.listVets();
    assert(Array.isArray(list), 'Expected list of veterinarians');
    assert(list.length >= 1, 'Expected at least 1 veterinarian in directory');

    const found = list.find((v) => v.id === Number(vetUserA.id));
    assert(found, 'Expected Vet A in directory list');
    assert.equal(found.fullName, vetUserA.fullName);
    assert.equal(found.password, undefined, 'Password field must never be exposed');
  });

  await t.test('2. Farmer Books Appointment with Exact GPS Location: stores latitude, longitude, and address', async () => {
    const futureDate = new Date(Date.now() + 86400000 * 2); // 2 days in future
    createdAppt = await appointmentService.bookAppointment(farmerUser.id, {
      vetId: Number(vetUserA.id),
      animalDescription: '2nd Lactation Murrah Buffalo',
      scheduledAt: futureDate.toISOString(),
      notes: 'Decreased milk yield and mild fever symptoms',
      locationLatitude: 16.5062,
      locationLongitude: 80.648,
      locationAddress: 'Plot 42, Kankipadu Farm Road, Vijayawada Rural, Andhra Pradesh 521151',
    });

    assert(createdAppt.id > 0, 'Expected positive appointment ID');
    assert.equal(createdAppt.farmerId, Number(farmerUser.id));
    assert.equal(createdAppt.vetId, Number(vetUserA.id));
    assert.equal(createdAppt.status, AppointmentStatus.PENDING);
    assert.equal(createdAppt.locationLatitude, 16.5062);
    assert.equal(createdAppt.locationLongitude, 80.648);
    assert.equal(createdAppt.locationAddress, 'Plot 42, Kankipadu Farm Road, Vijayawada Rural, Andhra Pradesh 521151');
    assert(createdAppt.googleMapsUrl.includes('16.5062,80.648'), 'Expected dynamic Google Maps URL');
  });

  await t.test('3. Coordinate Validation: rejects invalid latitude and longitude', async () => {
    const futureDate = new Date(Date.now() + 86400000 * 3);
    await assert.rejects(
      async () => {
        await appointmentService.bookAppointment(farmerUser.id, {
          vetId: Number(vetUserA.id),
          scheduledAt: futureDate.toISOString(),
          locationLatitude: 195.0, // Invalid latitude (> 90)
          locationLongitude: 80.0,
        });
      },
      (err) => {
        assert.match(err.message, /latitude/i);
        return true;
      }
    );
  });

  await t.test('4. Scheduling Conflict Guard: prevents overlapping bookings at the exact same time', async () => {
    await assert.rejects(
      async () => {
        await appointmentService.bookAppointment(farmerUser.id, {
          vetId: Number(vetUserA.id),
          animalDescription: 'Another cow',
          scheduledAt: createdAppt.scheduledAt,
        });
      },
      (err) => {
        assert.match(err.message, /already has a consultation scheduled/i);
        return true;
      }
    );
  });

  await t.test('5. Farmer Schedule: retrieves farmer appointments with location and maps URL', async () => {
    const list = await appointmentService.getMyAppointments(farmerUser.id);
    assert(Array.isArray(list));
    const found = list.find((a) => a.id === createdAppt.id);
    assert(found, 'Expected created appointment in farmer list');
    assert.equal(found.status, AppointmentStatus.PENDING);
    assert.equal(found.locationLatitude, 16.5062);
    assert(found.googleMapsUrl.includes('google.com/maps'));
  });

  await t.test('6. Vet Schedule: retrieves veterinarian appointments with location details', async () => {
    const list = await appointmentService.getVetSchedule(vetUserA.id);
    assert(Array.isArray(list));
    const found = list.find((a) => a.id === createdAppt.id);
    assert(found, 'Expected appointment in Vet A schedule');
    assert.equal(found.locationAddress, 'Plot 42, Kankipadu Farm Road, Vijayawada Rural, Andhra Pradesh 521151');
    assert(found.googleMapsUrl.includes('query=16.5062,80.648'));
  });

  await t.test('7. User Isolation: Vet B cannot update Vet A appointment', async () => {
    await assert.rejects(
      async () => {
        await appointmentService.updateStatus(vetUserB.id, createdAppt.id, AppointmentStatus.CONFIRMED);
      },
      (err) => {
        assert.match(err.message, /not found or access denied/i);
        return true;
      }
    );
  });

  await t.test('8. Veterinarian Lifecycle: PENDING -> CONFIRMED -> IN_PROGRESS -> COMPLETED', async () => {
    // A. Confirm
    const confirmed = await appointmentService.updateStatus(
      vetUserA.id,
      createdAppt.id,
      AppointmentStatus.CONFIRMED,
      'Confirmed visit for 10:00 AM'
    );
    assert.equal(confirmed.status, AppointmentStatus.CONFIRMED);
    assert.equal(confirmed.vetNotes, 'Confirmed visit for 10:00 AM');

    // B. In Progress
    const inProgress = await appointmentService.updateStatus(
      vetUserA.id,
      createdAppt.id,
      AppointmentStatus.IN_PROGRESS
    );
    assert.equal(inProgress.status, AppointmentStatus.IN_PROGRESS);

    // C. Completed
    const completed = await appointmentService.updateStatus(
      vetUserA.id,
      createdAppt.id,
      AppointmentStatus.COMPLETED,
      'Administered antiparasitic injection & mineral supplement'
    );
    assert.equal(completed.status, AppointmentStatus.COMPLETED);
  });

  await t.test('9. Veterinarian Earnings: calculates revenue from completed appointments', async () => {
    const earnings = await appointmentService.getVetEarnings(vetUserA.id);
    assert(typeof earnings.totalEarnings === 'number');
    assert(earnings.completedVisits >= 1, 'Expected at least 1 completed visit');
    assert(earnings.totalEarnings >= 500, 'Expected at least ₹500 fee credited');
    assert(Array.isArray(earnings.recentTransactions));
    assert(Array.isArray(earnings.monthlyBreakdown));
  });

  await t.test('10. Farmer Cancellation: Farmer can cancel a pending consultation', async () => {
    const futureDate = new Date(Date.now() + 86400000 * 5);
    const apptToCancel = await appointmentService.bookAppointment(farmerUser.id, {
      vetId: Number(vetUserA.id),
      animalDescription: 'Sheep flock checkup',
      scheduledAt: futureDate.toISOString(),
      locationLatitude: 16.3067,
      locationLongitude: 80.4365,
    });

    const cancelled = await appointmentService.cancelByFarmer(
      farmerUser.id,
      apptToCancel.id,
      'Farmer schedule conflict'
    );
    assert.equal(cancelled.status, AppointmentStatus.CANCELLED);
  });

  t.after(async () => {
    // Cleanup created test appointments
    if (createdAppt) {
      await prisma.appointment.deleteMany({
        where: { id: { in: [BigInt(createdAppt.id)] } },
      });
    }
  });
});
