// ============================================================
// Notifications (Module 3, Weeks 5-6)
//
// Currently SIMULATED: instead of actually sending an email/SMS, this
// logs the message and records it in the `notifications` table so it's
// visible for demo/admin purposes.
//
// To swap in a real provider later (e.g. Resend, SendGrid, Twilio),
// only `dispatch()` needs to change - everything that calls
// `sendNotification()` stays the same.
// ============================================================

import { pool } from "../db.js";

async function dispatch({ channel, recipient, subject, body }) {
  // --- SIMULATED SEND ---
  console.log(`\n📧 [SIMULATED ${channel.toUpperCase()}] to ${recipient}`);
  if (subject) console.log(`   Subject: ${subject}`);
  console.log(`   ${body}\n`);

  // Real version later, e.g. with Resend:
  // await resend.emails.send({ from: 'donations@yourapp.org', to: recipient, subject, html: body });
}

/**
 * Sends (simulated) and logs a notification tied to a submission.
 */
export async function sendNotification({ submissionId, channel = "email", recipient, subject, body }) {
  await dispatch({ channel, recipient, subject, body });

  await pool.query(
    `INSERT INTO notifications (submission_id, channel, recipient, subject, body)
     VALUES ($1, $2, $3, $4, $5)`,
    [submissionId, channel, recipient, subject || null, body]
  );
}

/** Notification sent to the donor once their pickup is scheduled. */
export function donorPickupConfirmation({ donorName, ngoName, pickupDate, pickupSlot }) {
  return {
    subject: "Your donation pickup is scheduled",
    body: `Hi ${donorName}, your donation pickup with ${ngoName} is confirmed for ${pickupDate} (${pickupSlot}). Thank you for donating!`
  };
}

/** Notification sent to the donor when no NGO currently needs their items and they're waitlisted. */
export function waitlistConfirmation({ donorName, items }) {
  const itemSummary = items.map((i) => `${i.quantity}x ${i.label}`).join(", ");
  return {
    subject: "You're on the waiting list",
    body: `Hi ${donorName}, no NGO currently needs ${itemSummary}, so we've saved your donation on our waiting list. We'll notify you as soon as a match comes up.`
  };
}

/** Notification sent to the NGO when a donor schedules a pickup with them. */
export function ngoNewDonationAlert({ ngoName, donorName, items, pickupDate, pickupSlot }) {
  const itemSummary = items.map((i) => `${i.quantity}x ${i.label}`).join(", ");
  return {
    subject: "New donation scheduled",
    body: `Hi ${ngoName}, ${donorName} has scheduled a donation pickup for ${pickupDate} (${pickupSlot}). Items: ${itemSummary}.`
  };
}
