import nodemailer from "nodemailer";
import twilio from "twilio";
import { pool } from "../db.js";

// ================================
// Email Configuration
// ================================
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ================================
// Twilio Configuration
// ================================
const client = twilio(
  process.env.TWILIO_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// ================================
// Save Notification Log
// ================================
async function saveNotification({
  submissionId,
  channel,
  recipient,
  subject,
  body,
  status,
}) {
  await pool.query(
    `INSERT INTO notifications
    (submission_id, channel, recipient, subject, body, status)
    VALUES ($1,$2,$3,$4,$5,$6)`,
    [submissionId, channel, recipient, subject, body, status]
  );
}

// ================================
// EMAIL
// ================================
export async function sendEmail({
  submissionId,
  recipient,
  subject,
  body,
}) {
  if (!recipient) return;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: recipient,
      subject,
      text: body,
    });

    await saveNotification({
      submissionId,
      channel: "email",
      recipient,
      subject,
      body,
      status: "sent",
    });

    console.log("✅ Email Sent");
  } catch (err) {
    console.error("Email:", err.message);

    await saveNotification({
      submissionId,
      channel: "email",
      recipient,
      subject,
      body,
      status: "failed",
    });
  }
}

// ================================
// SMS
// ================================
export async function sendSMS({
  submissionId,
  recipient,
  body,
}) {
  if (!recipient) return;

  try {
    await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE,
      to: recipient,
    });

    await saveNotification({
      submissionId,
      channel: "sms",
      recipient,
      subject: null,
      body,
      status: "sent",
    });

    console.log("✅ SMS Sent");
  } catch (err) {
    console.error("SMS:", err.message);

    await saveNotification({
      submissionId,
      channel: "sms",
      recipient,
      subject: null,
      body,
      status: "failed",
    });
  }
}

// ================================
// WhatsApp
// ================================
export async function sendWhatsApp({
  submissionId,
  recipient,
  body,
}) {
  if (!recipient) return;

  try {
    await client.messages.create({
      body,
      from: process.env.TWILIO_WHATSAPP,
      to: `whatsapp:${recipient}`,
    });

    await saveNotification({
      submissionId,
      channel: "whatsapp",
      recipient,
      subject: null,
      body,
      status: "sent",
    });

    console.log("✅ WhatsApp Sent");
  } catch (err) {
    console.error("WhatsApp:", err.message);

    await saveNotification({
      submissionId,
      channel: "whatsapp",
      recipient,
      subject: null,
      body,
      status: "failed",
    });
  }
}

// ================================
// Generic Notification
// ================================
export async function sendNotification({
  submissionId,
  recipient,
  phone,
  subject,
  body,
}) {
  await sendEmail({
    submissionId,
    recipient,
    subject,
    body,
  });

  if (phone) {
    await sendSMS({
      submissionId,
      recipient: phone,
      body,
    });

    await sendWhatsApp({
      submissionId,
      recipient: phone,
      body,
    });
  }
}

// =======================================================
// Pickup Notifications
// Sends notifications to BOTH donor and NGO
// =======================================================
export async function sendPickupNotifications({
  submissionId,
  donor,
  ngo,
  pickupDate,
  pickupSlot,
  items = [],
}) {

  // -------------------------
  // DONOR NOTIFICATION
  // -------------------------
  const donorSubject = "Donation Pickup Scheduled";

  const donorBody = `Hi ${donor.name},

Your donation pickup has been confirmed.

NGO:
${ngo.name}

Pickup Date:
${pickupDate}

Pickup Time:
${pickupSlot}

Thank you for supporting the community.

-ReGive`;

  await sendNotification({
    submissionId,
    recipient: donor.email,
    phone: donor.phone,
    subject: donorSubject,
    body: donorBody,
  });

  // -------------------------
  // NGO NOTIFICATION
  // -------------------------
  if (ngo.email) {

    const itemSummary = items
      .map(item => `${item.quantity} × ${item.label}`)
      .join("\n");

    const ngoSubject = "New Donation Scheduled";

    const ngoBody = `Hello ${ngo.name},

A donor has scheduled a donation.

Donor:
${donor.name}

Items:
${itemSummary}

Pickup Date:
${pickupDate}

Pickup Time:
${pickupSlot}

-ReGive`;

    await sendNotification({
      submissionId,
      recipient: ngo.email,
      phone: ngo.phone,
      subject: ngoSubject,
      body: ngoBody,
    });
  }
}

// ================================
// Templates
// ================================
export function donorPickupConfirmation({
  donorName,
  ngoName,
  pickupDate,
  pickupSlot,
}) {
  return {
    subject: "Donation Pickup Scheduled",
    body: `Hi ${donorName},

Your donation pickup has been scheduled.

NGO:
${ngoName}

Date:
${pickupDate}

Time:
${pickupSlot}

Thank you for donating.

-ReGive`,
  };
}

export function ngoNewDonationAlert({
  ngoName,
  donorName,
  items,
  pickupDate,
  pickupSlot,
}) {

  const itemSummary = items
    .map(i => `${i.quantity} × ${i.label}`)
    .join("\n");

  return {
    subject: "New Donation Scheduled",
    body: `Hello ${ngoName},

A donor (${donorName}) has scheduled a donation.

Items:
${itemSummary}

Pickup Date:
${pickupDate}

Pickup Time:
${pickupSlot}

-ReGive`,
  };
}

export function waitlistConfirmation({
  donorName,
  items,
}) {

  const itemSummary = items
    .map(i => `${i.quantity} × ${i.label}`)
    .join("\n");

  return {
    subject: "Donation Waitlisted",
    body: `Hi ${donorName},

Currently no NGO requires:

${itemSummary}

Your donation has been placed on our waiting list.

We'll notify you automatically once a matching NGO is found.

Thank you for your generosity.

-ReGive`,
  };
}