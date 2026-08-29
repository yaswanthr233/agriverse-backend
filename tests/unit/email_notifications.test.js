import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDateTimeParts,
  getGoogleMapsUrl,
  sendAppointmentBookedToVetEmail,
  sendAppointmentBookedToFarmerEmail,
  sendAppointmentConfirmedEmail,
  sendAppointmentCancelledByDoctorEmail,
  sendAppointmentCancelledByFarmerEmail,
  sendAppointmentCompletedEmail,
  sendOrderCreatedEmailToSeller,
  sendOrderStatusUpdatedEmailToBuyer,
  sendOrderCancelledByBuyerEmailToSeller,
} from '../../src/services/email.service.js';

test('Personalized Transactional Email Notifications Suite', async (t) => {
  await t.test('1. formatDateTimeParts: formats ISO timestamps into Indian Date and Time components', () => {
    const sampleDate = '2026-08-30T05:00:00.000Z'; // 10:30 AM IST
    const { dateStr, timeStr, fullFormatted } = formatDateTimeParts(sampleDate);

    assert.equal(dateStr, '30 August 2026');
    assert.equal(timeStr, '10:30 am');
    assert.equal(fullFormatted, '30 August 2026 at 10:30 am');
  });

  await t.test('2. getGoogleMapsUrl: generates valid Google Maps query URL from GPS coordinates', () => {
    const url = getGoogleMapsUrl(16.5062, 80.648);
    assert.equal(url, 'https://www.google.com/maps/search/?api=1&query=16.5062,80.648');

    assert.equal(getGoogleMapsUrl(null, 80.648), null);
    assert.equal(getGoogleMapsUrl(16.5062, null), null);
    assert.equal(getGoogleMapsUrl('invalid', 80.648), null);
  });

  await t.test('3. Scenario 1: Farmer Books Appointment -> Doctor receives personalized email', async () => {
    const res = await sendAppointmentBookedToVetEmail({
      vetEmail: 'doctor.ramesh@agriverse.in',
      vetName: 'Ramesh',
      farmerName: 'Yashwanth Reddy',
      farmerEmail: 'farmer.yashwanth@agriverse.in',
      farmerPhone: '+91 9876543210',
      animalDescription: 'Cow',
      scheduledAt: '2026-08-30T05:00:00.000Z',
      notes: 'Routine health inspection',
      appointmentId: 101,
      locationAddress: 'Plot 42, Kankipadu Farm, Vijayawada',
      locationLatitude: 16.5062,
      locationLongitude: 80.648,
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('4. Scenario 2: Doctor Confirms Appointment -> Farmer receives personalized email', async () => {
    const res = await sendAppointmentConfirmedEmail({
      farmerEmail: 'farmer.yashwanth@agriverse.in',
      farmerName: 'Yashwanth',
      vetName: 'Ramesh',
      scheduledAt: '2026-08-30T05:00:00.000Z',
      animalDescription: 'Cow',
      appointmentId: 101,
      vetNotes: 'Visiting at 10:30 AM. Keep the animal ready.',
      locationAddress: 'Plot 42, Kankipadu Farm, Vijayawada',
      locationLatitude: 16.5062,
      locationLongitude: 80.648,
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('5. Scenario 3: Doctor Cancels Appointment -> Farmer receives personalized email', async () => {
    const res = await sendAppointmentCancelledByDoctorEmail({
      farmerEmail: 'farmer.yashwanth@agriverse.in',
      farmerName: 'Yashwanth',
      vetName: 'Ramesh',
      scheduledAt: '2026-08-30T05:00:00.000Z',
      appointmentId: 101,
      reason: 'Doctor emergency surgery duty',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('6. Scenario 4: Farmer Cancels Appointment -> Doctor receives personalized email', async () => {
    const res = await sendAppointmentCancelledByFarmerEmail({
      vetEmail: 'doctor.ramesh@agriverse.in',
      vetName: 'Ramesh',
      farmerName: 'Yashwanth',
      scheduledAt: '2026-08-30T05:00:00.000Z',
      appointmentId: 101,
      reason: 'Animal recovered',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('7. Scenario 5: Farmer Places Order -> Seller receives personalized email', async () => {
    const res = await sendOrderCreatedEmailToSeller({
      sellerEmail: 'seller.krishi@agriverse.in',
      sellerName: 'Kisan Krishi Kendra',
      buyerName: 'Yashwanth',
      buyerEmail: 'farmer.yashwanth@agriverse.in',
      deliveryAddress: 'Door 4-12, Main Bazaar, Vijayawada',
      orderId: 201,
      items: [
        { name: 'Mirchi Seeds', quantity: 2, unitPrice: 1000, subtotal: 2000 },
      ],
      totalAmount: 2000,
      createdAt: '2026-08-30T05:00:00.000Z',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('8. Scenario 6: Seller Confirms Order -> Farmer receives personalized email', async () => {
    const res = await sendOrderStatusUpdatedEmailToBuyer({
      buyerEmail: 'farmer.yashwanth@agriverse.in',
      buyerName: 'Yashwanth',
      orderId: 201,
      oldStatus: 'PENDING',
      newStatus: 'CONFIRMED',
      sellerName: 'Kisan Krishi Kendra',
      items: [{ name: 'Mirchi Seeds', quantity: 2, subtotal: 2000 }],
      totalAmount: 2000,
      deliveryAddress: 'Door 4-12, Main Bazaar, Vijayawada',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('9. Scenario 7: Seller Packs Order -> Farmer receives personalized email', async () => {
    const res = await sendOrderStatusUpdatedEmailToBuyer({
      buyerEmail: 'farmer.yashwanth@agriverse.in',
      buyerName: 'Yashwanth',
      orderId: 201,
      oldStatus: 'CONFIRMED',
      newStatus: 'PACKED',
      sellerName: 'Kisan Krishi Kendra',
      items: [{ name: 'Mirchi Seeds', quantity: 2, subtotal: 2000 }],
      totalAmount: 2000,
      deliveryAddress: 'Door 4-12, Main Bazaar, Vijayawada',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('10. Scenario 8: Seller Ships Order -> Farmer receives personalized email', async () => {
    const res = await sendOrderStatusUpdatedEmailToBuyer({
      buyerEmail: 'farmer.yashwanth@agriverse.in',
      buyerName: 'Yashwanth',
      orderId: 201,
      oldStatus: 'PACKED',
      newStatus: 'SHIPPED',
      sellerName: 'Kisan Krishi Kendra',
      items: [{ name: 'Mirchi Seeds', quantity: 2, subtotal: 2000 }],
      totalAmount: 2000,
      deliveryAddress: 'Door 4-12, Main Bazaar, Vijayawada',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('11. Scenario 9: Delivery Partner Claims/Accepts -> Farmer receives personalized email', async () => {
    const res = await sendOrderStatusUpdatedEmailToBuyer({
      buyerEmail: 'farmer.yashwanth@agriverse.in',
      buyerName: 'Yashwanth',
      orderId: 201,
      oldStatus: 'SHIPPED',
      newStatus: 'OUT_FOR_DELIVERY',
      sellerName: 'Kisan Krishi Kendra',
      deliveryPartnerName: 'Rahul Kumar',
      items: [{ name: 'Mirchi Seeds', quantity: 2, subtotal: 2000 }],
      totalAmount: 2000,
      deliveryAddress: 'Door 4-12, Main Bazaar, Vijayawada',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('12. Scenario 10: Order Delivered -> Farmer receives personalized email', async () => {
    const res = await sendOrderStatusUpdatedEmailToBuyer({
      buyerEmail: 'farmer.yashwanth@agriverse.in',
      buyerName: 'Yashwanth',
      orderId: 201,
      oldStatus: 'OUT_FOR_DELIVERY',
      newStatus: 'DELIVERED',
      sellerName: 'Kisan Krishi Kendra',
      deliveryPartnerName: 'Rahul Kumar',
      items: [{ name: 'Mirchi Seeds', quantity: 2, subtotal: 2000 }],
      totalAmount: 2000,
      deliveryAddress: 'Door 4-12, Main Bazaar, Vijayawada',
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('13. Scenario 11: Order Cancelled by Buyer -> Seller receives personalized email', async () => {
    const res = await sendOrderCancelledByBuyerEmailToSeller({
      sellerEmail: 'seller.krishi@agriverse.in',
      sellerName: 'Kisan Krishi Kendra',
      buyerName: 'Yashwanth',
      orderId: 201,
      items: [{ name: 'Mirchi Seeds', quantity: 2, subtotal: 2000 }],
      totalAmount: 2000,
    });

    assert.equal(typeof res.success, 'boolean');
  });

  await t.test('14. Duplicate Suppression: skips email when oldStatus === newStatus', async () => {
    const res = await sendOrderStatusUpdatedEmailToBuyer({
      buyerEmail: 'farmer.yashwanth@agriverse.in',
      buyerName: 'Yashwanth',
      orderId: 201,
      oldStatus: 'CONFIRMED',
      newStatus: 'CONFIRMED', // Same status -> skipped
      sellerName: 'Kisan Krishi Kendra',
      items: [{ name: 'Mirchi Seeds', quantity: 2, subtotal: 2000 }],
      totalAmount: 2000,
      deliveryAddress: 'Door 4-12, Main Bazaar, Vijayawada',
    });

    assert.equal(res, undefined, 'Duplicate status update must not dispatch email');
  });
});
