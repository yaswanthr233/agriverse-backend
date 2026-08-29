import dns from 'node:dns';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

if (dns.setDefaultResultOrder) {
  try {
    dns.setDefaultResultOrder('ipv4first');
  } catch {}
}

/**
 * Formats a Date into standard Indian format (e.g., '30 August 2026' and '10:30 AM').
 */
export function formatDateTimeParts(date) {
  if (!date) return { dateStr: 'N/A', timeStr: 'N/A', fullFormatted: 'N/A' };
  const d = new Date(date);
  if (isNaN(d.getTime())) return { dateStr: 'N/A', timeStr: 'N/A', fullFormatted: 'N/A' };

  const dateStr = d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  const timeStr = d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });

  return { dateStr, timeStr, fullFormatted: `${dateStr} at ${timeStr}` };
}

/**
 * Builds dynamic Google Maps search link from latitude and longitude.
 */
export function getGoogleMapsUrl(latitude, longitude) {
  if (latitude == null || longitude == null) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (isNaN(lat) || isNaN(lng)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

// Lazy-initialized nodemailer transporter
let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const port = env.SMTP_PORT || 465;
  const isSecure = port === 465;
  const rawPassword = env.SMTP_PASSWORD || '';
  const cleanPassword = rawPassword.replace(/\s+/g, ''); // Handles Google App Passwords with spaces

  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST || 'smtp.gmail.com',
    port: port,
    secure: isSecure,
    auth: {
      user: env.SMTP_USERNAME,
      pass: cleanPassword,
    },
    lookup: (hostname, options, callback) => {
      dns.lookup(hostname, { family: 4 }, callback);
    },
    connectionTimeout: 5000,
    socketTimeout: 5000,
    greetingTimeout: 5000,
    tls: {
      rejectUnauthorized: false,
    },
  });

  return cachedTransporter;
}

/**
 * Dispatches an email via Nodemailer with non-blocking error handling.
 * Failures are safely logged without interrupting core application transactions.
 */
async function sendMail({ to, subject, html, text }) {
  const fromName = env.SMTP_FROM_NAME || 'AgriNexus';
  const fromEmail = env.SMTP_FROM_EMAIL || env.SMTP_USERNAME || 'yaswanthr233@gmail.com';
  const fromHeader = `"${fromName}" <${fromEmail}>`;

  if (!env.EMAIL_ENABLED || !env.SMTP_USERNAME || !env.SMTP_PASSWORD) {
    console.log(`[email:simulated] -> "${to}" | Subject: "${subject}"`);
    return { success: true, simulated: true };
  }

  console.log(`Preparing notification for: ${to}`);
  console.log(`Sending email: "${subject}"...`);

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: fromHeader,
      to,
      subject,
      text: text || '',
      html,
    });

    console.log(`Appointment / Order email sent successfully. (MessageId: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`Email delivery failed: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Wraps HTML content into an AgriVerse branded email template.
 */
function wrapTemplate({ title, badge, content, actionUrl, actionText }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.5; }
    .container { max-width: 580px; margin: 24px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #15803d 0%, #16a34a 100%); padding: 26px 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { margin: 4px 0 0 0; font-size: 13px; opacity: 0.9; }
    .body { padding: 28px 24px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 14px; }
    .badge-pending { background: #fef3c7; color: #92400e; }
    .badge-confirmed { background: #dcfce7; color: #166534; }
    .badge-packed { background: #e0e7ff; color: #3730a3; }
    .badge-shipped { background: #e0f2fe; color: #075985; }
    .badge-out_for_delivery { background: #fef08a; color: #854d0e; }
    .badge-delivered { background: #dcfce7; color: #166534; }
    .badge-cancelled { background: #fee2e2; color: #991b1b; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #edf2f7; font-size: 13px; }
    .row:last-child { border-bottom: none; }
    .label { color: #64748b; font-weight: 500; }
    .value { color: #0f172a; font-weight: 600; text-align: right; }
    .btn { display: inline-block; background: #16a34a; color: #ffffff !important; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 14px; margin-top: 16px; }
    .footer { background: #f8fafc; padding: 16px 24px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🌾 AgriVerse</h1>
      <p>Smart Agritech Ecosystem Platform</p>
    </div>
    <div class="body">
      ${badge ? `<div class="badge badge-${badge.toLowerCase()}">${badge.replace(/_/g, ' ')}</div>` : ''}
      <h2 style="margin: 0 0 12px 0; font-size: 18px; color: #0f172a;">${title}</h2>
      ${content}
      ${actionUrl && actionText ? `<div style="text-align: center; margin-top: 20px;"><a href="${actionUrl}" class="btn" target="_blank" rel="noopener noreferrer">${actionText}</a></div>` : ''}
    </div>
    <div class="footer">
      <p style="margin: 0;">© ${new Date().getFullYear()} AgriVerse. All rights reserved.</p>
      <p style="margin: 4px 0 0 0;">Empowering farmers, veterinarians, sellers, and delivery partners across India.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

export async function sendOtpEmail(to, otp, fullName) {
  const subject = 'Your AgriVerse Verification Code';
  const html = wrapTemplate({
    title: 'Verify Your Email Address',
    content: `
      <p>Hello <strong>${fullName || 'Farmer'}</strong>,</p>
      <p>Please use the following 6-digit verification code to complete your AgriVerse registration:</p>
      <div style="background: #f1f5f9; padding: 16px; text-align: center; border-radius: 8px; margin: 16px 0;">
        <span style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #16a34a;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #64748b;">This code expires in 5 minutes. If you did not request this, please ignore this email.</p>
    `,
  });

  return sendMail({ to, subject, html, text: `Your AgriVerse verification code is: ${otp}` });
}

export async function sendPasswordResetSuccessEmail(to, fullName) {
  const subject = 'Your AgriVerse Password Has Been Reset';
  const html = wrapTemplate({
    title: 'Password Reset Successful',
    content: `
      <p>Hello <strong>${fullName || 'User'}</strong>,</p>
      <p>Your password for your AgriVerse account has been successfully updated.</p>
      <p>If you did not perform this change, please contact support immediately.</p>
    `,
  });

  return sendMail({ to, subject, html, text: 'Your AgriVerse password has been reset successfully.' });
}

/**
 * 2. VETERINARY — FARMER BOOKS APPOINTMENT
 * Dispatches personalized email to Veterinarian.
 */
export async function sendAppointmentBookedToVetEmail({
  vetEmail,
  vetName,
  farmerName,
  farmerEmail,
  farmerPhone,
  animalDescription,
  scheduledAt,
  notes,
  appointmentId,
  locationAddress,
  locationLatitude,
  locationLongitude,
}) {
  const { dateStr, timeStr } = formatDateTimeParts(scheduledAt);
  const subject = `${farmerName} booked a veterinary appointment with you - AgriVerse`;
  const mapsUrl = getGoogleMapsUrl(locationLatitude, locationLongitude);
  const locationInfo = locationAddress
    ? locationAddress
    : locationLatitude != null && locationLongitude != null
      ? `Lat: ${locationLatitude.toFixed(5)}, Long: ${locationLongitude.toFixed(5)}`
      : 'Location not specified';

  const content = `
    <p>Hello <strong>Dr. ${vetName}</strong>,</p>
    <p><strong>${farmerName}</strong> has booked a veterinary appointment with you.</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Appointment Details:</div>
    <div class="card">
      <div class="row"><span class="label">Farmer</span><span class="value">${farmerName}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
      <div class="row"><span class="label">Time</span><span class="value">${timeStr}</span></div>
      <div class="row"><span class="label">Animal</span><span class="value">${animalDescription || 'Livestock'}</span></div>
      <div class="row"><span class="label">Location</span><span class="value">${locationInfo}</span></div>
      ${notes ? `<div class="row"><span class="label">Notes</span><span class="value">${notes}</span></div>` : ''}
      <div class="row"><span class="label">Appointment ID</span><span class="value">#${appointmentId}</span></div>
      <div class="row"><span class="label">Status</span><span class="value">Pending</span></div>
    </div>
    <p style="margin-top: 14px;">Please open AgriVerse to review and confirm this appointment.</p>
  `;

  const html = wrapTemplate({
    title: 'New Veterinary Appointment Request',
    badge: 'PENDING',
    content,
    actionUrl: mapsUrl,
    actionText: mapsUrl ? '🗺️ Open Visit Location in Google Maps' : undefined,
  });

  return sendMail({ to: vetEmail, subject, html });
}

/**
 * Dispatches confirmation receipt email to Farmer upon booking an appointment.
 */
export async function sendAppointmentBookedToFarmerEmail({
  farmerEmail,
  farmerName,
  vetName,
  animalDescription,
  scheduledAt,
  appointmentId,
  locationAddress,
  locationLatitude,
  locationLongitude,
}) {
  const { dateStr, timeStr } = formatDateTimeParts(scheduledAt);
  const subject = `Veterinary appointment requested with Dr. ${vetName} - AgriVerse`;
  const locationInfo = locationAddress
    ? locationAddress
    : locationLatitude != null && locationLongitude != null
      ? `Lat: ${locationLatitude.toFixed(5)}, Long: ${locationLongitude.toFixed(5)}`
      : 'Location not specified';

  const content = `
    <p>Hello <strong>${farmerName}</strong>,</p>
    <p>Your veterinary appointment request with <strong>Dr. ${vetName}</strong> has been submitted.</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Appointment Details:</div>
    <div class="card">
      <div class="row"><span class="label">Veterinarian</span><span class="value">Dr. ${vetName}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
      <div class="row"><span class="label">Time</span><span class="value">${timeStr}</span></div>
      <div class="row"><span class="label">Animal</span><span class="value">${animalDescription || 'Livestock'}</span></div>
      <div class="row"><span class="label">Location</span><span class="value">${locationInfo}</span></div>
      <div class="row"><span class="label">Appointment ID</span><span class="value">#${appointmentId}</span></div>
      <div class="row"><span class="label">Status</span><span class="value">Pending</span></div>
    </div>
    <p style="margin-top: 14px;">Dr. ${vetName} will review your request. You will receive an email confirmation once accepted.</p>
  `;

  const html = wrapTemplate({
    title: 'Appointment Request Submitted',
    badge: 'PENDING',
    content,
  });

  return sendMail({ to: farmerEmail, subject, html });
}

/**
 * 3. VETERINARY — DOCTOR CONFIRMS
 * Dispatches confirmation email to Farmer.
 */
export async function sendAppointmentConfirmedEmail({
  farmerEmail,
  farmerName,
  vetName,
  scheduledAt,
  animalDescription,
  appointmentId,
  vetNotes,
  locationAddress,
  locationLatitude,
  locationLongitude,
}) {
  const { dateStr, timeStr } = formatDateTimeParts(scheduledAt);
  const subject = `Dr. ${vetName} confirmed your appointment - AgriVerse`;
  const mapsUrl = getGoogleMapsUrl(locationLatitude, locationLongitude);
  const locationInfo = locationAddress
    ? locationAddress
    : locationLatitude != null && locationLongitude != null
      ? `Lat: ${locationLatitude.toFixed(5)}, Long: ${locationLongitude.toFixed(5)}`
      : 'Location not specified';

  const content = `
    <p>Hello <strong>${farmerName}</strong>,</p>
    <p><strong>Dr. ${vetName}</strong> has confirmed your veterinary appointment.</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Appointment Details:</div>
    <div class="card">
      <div class="row"><span class="label">Veterinarian</span><span class="value">Dr. ${vetName}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
      <div class="row"><span class="label">Time</span><span class="value">${timeStr}</span></div>
      <div class="row"><span class="label">Location</span><span class="value">${locationInfo}</span></div>
      <div class="row"><span class="label">Animal</span><span class="value">${animalDescription || 'Livestock'}</span></div>
      <div class="row"><span class="label">Appointment ID</span><span class="value">#${appointmentId}</span></div>
      ${vetNotes ? `<div class="row"><span class="label">Doctor Notes</span><span class="value">${vetNotes}</span></div>` : ''}
      <div class="row"><span class="label">Status</span><span class="value" style="color: #16a34a;">Confirmed</span></div>
    </div>
    <p style="margin-top: 14px;">Please be available at the scheduled time.</p>
  `;

  const html = wrapTemplate({
    title: 'Veterinary Appointment Confirmed',
    badge: 'CONFIRMED',
    content,
    actionUrl: mapsUrl,
    actionText: mapsUrl ? 'View Farm Location on Map' : undefined,
  });

  return sendMail({ to: farmerEmail, subject, html });
}

/**
 * 4. VETERINARY — DOCTOR CANCELS
 * Dispatches cancellation email to Farmer.
 */
export async function sendAppointmentCancelledByDoctorEmail({
  farmerEmail,
  farmerName,
  vetName,
  scheduledAt,
  appointmentId,
  reason,
}) {
  const { dateStr, timeStr } = formatDateTimeParts(scheduledAt);
  const subject = `Dr. ${vetName} cancelled your appointment - AgriVerse`;

  const content = `
    <p>Hello <strong>${farmerName}</strong>,</p>
    <p><strong>Dr. ${vetName}</strong> has cancelled your veterinary appointment.</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Appointment Details:</div>
    <div class="card">
      <div class="row"><span class="label">Appointment</span><span class="value">#${appointmentId}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
      <div class="row"><span class="label">Time</span><span class="value">${timeStr}</span></div>
      ${reason ? `<div class="row"><span class="label">Reason</span><span class="value">${reason}</span></div>` : ''}
      <div class="row"><span class="label">Status</span><span class="value" style="color: #dc2626;">Cancelled</span></div>
    </div>
    <p style="margin-top: 14px;">Please open AgriVerse to view the appointment details or schedule a new consultation.</p>
  `;

  const html = wrapTemplate({
    title: 'Veterinary Appointment Cancelled',
    badge: 'CANCELLED',
    content,
  });

  return sendMail({ to: farmerEmail, subject, html });
}

/**
 * 5. VETERINARY — FARMER CANCELS
 * Dispatches cancellation email to Veterinarian.
 */
export async function sendAppointmentCancelledByFarmerEmail({
  vetEmail,
  vetName,
  farmerName,
  scheduledAt,
  appointmentId,
  reason,
}) {
  const { dateStr, timeStr } = formatDateTimeParts(scheduledAt);
  const subject = `${farmerName} cancelled a veterinary appointment - AgriVerse`;

  const content = `
    <p>Hello <strong>Dr. ${vetName}</strong>,</p>
    <p><strong>${farmerName}</strong> has cancelled the following veterinary appointment:</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Appointment Details:</div>
    <div class="card">
      <div class="row"><span class="label">Farmer</span><span class="value">${farmerName}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
      <div class="row"><span class="label">Time</span><span class="value">${timeStr}</span></div>
      <div class="row"><span class="label">Appointment ID</span><span class="value">#${appointmentId}</span></div>
      ${reason ? `<div class="row"><span class="label">Reason</span><span class="value">${reason}</span></div>` : ''}
      <div class="row"><span class="label">Status</span><span class="value" style="color: #dc2626;">Cancelled</span></div>
    </div>
    <p style="margin-top: 14px;">This time slot has been freed on your schedule.</p>
  `;

  const html = wrapTemplate({
    title: 'Appointment Cancelled',
    badge: 'CANCELLED',
    content,
  });

  return sendMail({ to: vetEmail, subject, html });
}

/**
 * Dispatches completion email with prescription notes to Farmer.
 */
export async function sendAppointmentCompletedEmail({
  farmerEmail,
  farmerName,
  vetName,
  scheduledAt,
  animalDescription,
  appointmentId,
  vetNotes,
  locationAddress,
}) {
  const { dateStr, timeStr } = formatDateTimeParts(scheduledAt);
  const subject = `Veterinary appointment completed by Dr. ${vetName} - AgriVerse`;

  const content = `
    <p>Hello <strong>${farmerName}</strong>,</p>
    <p>Your veterinary consultation with <strong>Dr. ${vetName}</strong> has been completed.</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Consultation Summary:</div>
    <div class="card">
      <div class="row"><span class="label">Appointment ID</span><span class="value">#${appointmentId}</span></div>
      <div class="row"><span class="label">Veterinarian</span><span class="value">Dr. ${vetName}</span></div>
      <div class="row"><span class="label">Animal</span><span class="value">${animalDescription || 'Livestock'}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
      <div class="row"><span class="label">Time</span><span class="value">${timeStr}</span></div>
      ${locationAddress ? `<div class="row"><span class="label">Location</span><span class="value">${locationAddress}</span></div>` : ''}
      ${vetNotes ? `<div class="row"><span class="label">Prescription / Notes</span><span class="value">${vetNotes}</span></div>` : ''}
      <div class="row"><span class="label">Status</span><span class="value" style="color: #16a34a;">Completed</span></div>
    </div>
    <p style="margin-top: 14px;">Thank you for choosing AgriVerse for your farm livestock care.</p>
  `;

  const html = wrapTemplate({
    title: 'Consultation Completed',
    badge: 'COMPLETED',
    content,
  });

  return sendMail({ to: farmerEmail, subject, html });
}

/**
 * 6. ORDER — FARMER PLACES ORDER
 * Dispatches personalized email to Seller.
 */
export async function sendOrderCreatedEmailToSeller({
  sellerEmail,
  sellerName,
  buyerName,
  buyerEmail,
  deliveryAddress,
  orderId,
  items,
  totalAmount,
  createdAt,
}) {
  const { fullFormatted } = formatDateTimeParts(createdAt);
  const subject = `${buyerName} placed an order - AgriVerse`;

  const itemRowsHtml = items
    .map(
      (i) => `
      <div class="row">
        <span class="label">${i.name || i.productName} × ${i.quantity}</span>
        <span class="value">₹${Number(i.subtotal || i.unitPrice * i.quantity).toLocaleString('en-IN')}</span>
      </div>`
    )
    .join('');

  const content = `
    <p>Hello <strong>${sellerName}</strong>,</p>
    <p><strong>${buyerName}</strong> has placed a new order for your product.</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Order Details:</div>
    <div class="card">
      <div class="row"><span class="label">Buyer</span><span class="value">${buyerName}</span></div>
      <div class="row"><span class="label">Order ID</span><span class="value">#${orderId}</span></div>
      <div style="margin: 8px 0 4px 0; font-size: 12px; font-weight: 600; color: #475569;">Products:</div>
      ${itemRowsHtml}
      <div class="row" style="border-top: 2px solid #cbd5e1; margin-top: 8px; font-size: 14px;">
        <span class="label" style="font-weight: 700; color: #0f172a;">Total</span>
        <span class="value" style="font-weight: 700; color: #16a34a;">₹${Number(totalAmount).toLocaleString('en-IN')}</span>
      </div>
      <div class="row"><span class="label">Delivery Address</span><span class="value">${deliveryAddress || 'Standard Delivery'}</span></div>
      <div class="row"><span class="label">Order Date</span><span class="value">${fullFormatted}</span></div>
      <div class="row"><span class="label">Status</span><span class="value">Pending</span></div>
    </div>
    <p style="margin-top: 14px;">Please open AgriVerse to review and process the order.</p>
  `;

  const html = wrapTemplate({
    title: 'New Order Received',
    badge: 'PENDING',
    content,
  });

  return sendMail({ to: sellerEmail, subject, html });
}

/**
 * 7, 8, 9, 10, 11, 12, 13. ORDER STATUS TRANSITION EMAILS
 * Dispatches personalized emails based on who made the change, what happened, and next steps.
 */
export async function sendOrderStatusUpdatedEmailToBuyer({
  buyerEmail,
  buyerName,
  orderId,
  oldStatus,
  newStatus,
  sellerName,
  deliveryPartnerName,
  items,
  totalAmount,
  deliveryAddress,
}) {
  // Prevent duplicate emails if status hasn't changed
  if (oldStatus && String(oldStatus).toUpperCase() === String(newStatus).toUpperCase()) {
    return;
  }

  const cleanStatus = String(newStatus).toUpperCase().trim();
  const sName = sellerName || 'The seller';
  const dpName = deliveryPartnerName || 'The delivery partner';

  let subject = '';
  let actionStatement = '';
  let nextSteps = '';

  switch (cleanStatus) {
    case 'CONFIRMED':
      subject = `Your order was confirmed by ${sName} - AgriVerse`;
      actionStatement = `<strong>${sName}</strong> has confirmed your order.`;
      nextSteps = 'The seller is now preparing your order.';
      break;
    case 'PACKED':
      subject = `Your order has been packed - AgriVerse`;
      actionStatement = `<strong>${sName}</strong> has packed your order.`;
      nextSteps = 'Your order is ready for shipping.';
      break;
    case 'SHIPPED':
      subject = `Your order has been shipped - AgriVerse`;
      actionStatement = `<strong>${sName}</strong> has shipped your order.`;
      nextSteps = 'Your order will now be handled by the delivery partner according to the AgriVerse delivery workflow.';
      break;
    case 'OUT_FOR_DELIVERY':
      subject = `Your order is out for delivery - AgriVerse`;
      actionStatement = `<strong>${dpName}</strong> has accepted your delivery and is on the way.`;
      nextSteps = 'Please ensure someone is available at the delivery address to receive the package.';
      break;
    case 'DELIVERED':
      subject = `Your order has been delivered - AgriVerse`;
      actionStatement = `Your AgriVerse order #${orderId} has been successfully delivered by <strong>${dpName}</strong>.`;
      nextSteps = 'Thank you for using AgriVerse.';
      break;
    case 'CANCELLED':
      subject = `${sName} cancelled your order #${orderId} - AgriVerse`;
      actionStatement = `<strong>${sName}</strong> has cancelled your order #${orderId}.`;
      nextSteps = 'Any payment processed will be refunded to your source account.';
      break;
    default:
      subject = `Your order status has been updated to ${cleanStatus} - AgriVerse`;
      actionStatement = `Your order status has been updated to <strong>${cleanStatus}</strong>.`;
      nextSteps = 'Please open AgriVerse to view the latest order status.';
  }

  const itemRowsHtml = (items || [])
    .map(
      (i) => `
      <div class="row">
        <span class="label">${i.name || i.productName || 'Product'} × ${i.quantity}</span>
        <span class="value">₹${Number(i.subtotal || i.unitPrice * i.quantity).toLocaleString('en-IN')}</span>
      </div>`
    )
    .join('');

  const content = `
    <p>Hello <strong>${buyerName}</strong>,</p>
    <p>${actionStatement}</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Order Details:</div>
    <div class="card">
      <div class="row"><span class="label">Order</span><span class="value">#${orderId}</span></div>
      ${sellerName ? `<div class="row"><span class="label">Seller</span><span class="value">${sellerName}</span></div>` : ''}
      ${deliveryPartnerName && (cleanStatus === 'OUT_FOR_DELIVERY' || cleanStatus === 'DELIVERED') ? `<div class="row"><span class="label">${cleanStatus === 'DELIVERED' ? 'Delivered By' : 'Delivery Partner'}</span><span class="value">${deliveryPartnerName}</span></div>` : ''}
      ${itemRowsHtml ? `
        <div style="margin: 8px 0 4px 0; font-size: 12px; font-weight: 600; color: #475569;">Products:</div>
        ${itemRowsHtml}
      ` : ''}
      <div class="row" style="border-top: 2px solid #cbd5e1; margin-top: 8px; font-size: 14px;">
        <span class="label" style="font-weight: 700; color: #0f172a;">Total</span>
        <span class="value" style="font-weight: 700; color: #16a34a;">₹${Number(totalAmount).toLocaleString('en-IN')}</span>
      </div>
      <div class="row"><span class="label">Delivery Address</span><span class="value">${deliveryAddress || 'Standard Delivery'}</span></div>
      <div class="row"><span class="label">Status</span><span class="value">${cleanStatus.replace(/_/g, ' ')}</span></div>
    </div>
    <p style="margin-top: 14px;">${nextSteps}</p>
  `;

  const html = wrapTemplate({
    title: `Order ${cleanStatus.replace(/_/g, ' ')}`,
    badge: cleanStatus,
    content,
  });

  return sendMail({ to: buyerEmail, subject, html });
}

/**
 * 13. ORDER CANCELLED BY BUYER -> Notify Seller
 */
export async function sendOrderCancelledByBuyerEmailToSeller({
  sellerEmail,
  sellerName,
  buyerName,
  orderId,
  items,
  totalAmount,
}) {
  const subject = `${buyerName} cancelled order #${orderId} - AgriVerse`;

  const itemRowsHtml = (items || [])
    .map(
      (i) => `
      <div class="row">
        <span class="label">${i.name || i.productName || 'Product'} × ${i.quantity}</span>
        <span class="value">₹${Number(i.subtotal || i.unitPrice * i.quantity).toLocaleString('en-IN')}</span>
      </div>`
    )
    .join('');

  const content = `
    <p>Hello <strong>${sellerName}</strong>,</p>
    <p><strong>${buyerName}</strong> has cancelled order #${orderId}.</p>
    <div style="margin: 14px 0 6px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase;">Cancelled Order Details:</div>
    <div class="card">
      <div class="row"><span class="label">Order ID</span><span class="value">#${orderId}</span></div>
      <div class="row"><span class="label">Buyer</span><span class="value">${buyerName}</span></div>
      ${itemRowsHtml ? `
        <div style="margin: 8px 0 4px 0; font-size: 12px; font-weight: 600; color: #475569;">Products:</div>
        ${itemRowsHtml}
      ` : ''}
      <div class="row" style="border-top: 2px solid #cbd5e1; margin-top: 8px; font-size: 14px;">
        <span class="label" style="font-weight: 700; color: #0f172a;">Total</span>
        <span class="value" style="font-weight: 700; color: #dc2626;">₹${Number(totalAmount).toLocaleString('en-IN')}</span>
      </div>
      <div class="row"><span class="label">Status</span><span class="value" style="color: #dc2626;">Cancelled</span></div>
    </div>
    <p style="margin-top: 14px;">Product inventory reserved for this order has been returned to your active stock.</p>
  `;

  const html = wrapTemplate({
    title: 'Order Cancelled',
    badge: 'CANCELLED',
    content,
  });

  return sendMail({ to: sellerEmail, subject, html });
}
