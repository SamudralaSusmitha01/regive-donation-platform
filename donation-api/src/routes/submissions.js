import { generateChecklist } from "../lib/packagingChecklist.js";
import { Router } from "express";
import QRCode from "qrcode";
import { pool } from "../db.js";
import {
  sendNotification,
  sendPickupNotifications,
  donorPickupConfirmation,
  ngoNewDonationAlert,
  waitlistConfirmation,
} from "../lib/notifications.js";
import { requireNgoAuth } from "../lib/ngoAuth.js";
import { publishToNgo } from "../lib/ngoEvents.js";

const NGO_PORTAL_URL = process.env.NGO_PORTAL_URL || "http://localhost:5174";

const router = Router();

const VALID_CATEGORIES = ["clothing", "food", "books", "electronics", "furniture", "utensils", "other"];

// POST /api/submissions/waitlist
// Called when the matching engine found no NGO for the donor's cart.
// Saves the donor + items with status 'waiting_list' so nothing is lost,
// and confirms it appears in the donor's status dashboard.
//
// Body:
// {
//   donor: { name, email, phone, address },
//   items: [{ category, label, quantity, confidence }]
// }
router.post("/waitlist", async (req, res) => {
  const { donor, items } = req.body;

  if (!donor?.name || !donor?.email) {
    return res.status(400).json({ error: "donor.name and donor.email are required" });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "items must be a non-empty array" });
  }
  for (const item of items) {
    if (!VALID_CATEGORIES.includes(item.category) || !item.label || !item.quantity) {
      return res.status(400).json({ error: "each item needs a valid category, label, and quantity" });
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const donorResult = await client.query(
      `INSERT INTO donors (name, email, phone, address)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone, address = EXCLUDED.address
       RETURNING id`,
      [donor.name, donor.email, donor.phone || null, donor.address || null]
    );
    const donorId = donorResult.rows[0].id;

    const submissionResult = await client.query(
      `INSERT INTO donation_submissions (donor_id, status)
       VALUES ($1, 'waiting_list')
       RETURNING id, created_at`,
      [donorId]
    );
    const submissionId = submissionResult.rows[0].id;

    await client.query(
      `INSERT INTO donation_status_history (submission_id, status, note)
       VALUES ($1, 'waiting_list', 'No matching NGO demand found at submission time')`,
      [submissionId]
    );

    for (const item of items) {
      await client.query(
        `INSERT INTO donation_items (submission_id, category, label, quantity, confidence)
         VALUES ($1, $2, $3, $4, $5)`,
        [submissionId, item.category, item.label, item.quantity, item.confidence ?? null]
      );
    }

    await client.query("COMMIT");

    try {
      const msg = waitlistConfirmation({
  donorName: donor.name,
  items,
});

await sendNotification({
  submissionId,
  recipient: donor.email,
  phone: donor.phone,
  subject: msg.subject,
  body: msg.body,
});

await waitlistConfirmation({
  donorName: donor.name,
  items,
});
    } catch (notifyErr) {
      console.error("Notification failed (waitlist submission still succeeded):", notifyErr);
    }

    res.status(201).json({
      submissionId,
      status: "waiting_list",
      createdAt: submissionResult.rows[0].created_at
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to save to waiting list" });
  } finally {
    client.release();
  }
});

// GET /api/submissions?donorEmail=...
// Powers the donor status dashboard: every submission this donor has made,
// each with its items and (if any) accepted NGO match, newest first.
router.get("/", async (req, res) => {
  const { donorEmail } = req.query;
  if (!donorEmail) {
    return res.status(400).json({ error: "donorEmail query param is required" });
  }

  try {
    const submissionsResult = await pool.query(
      `SELECT s.id, s.status, s.pickup_date, s.pickup_time_slot, s.created_at
       FROM donation_submissions s
       JOIN donors d ON d.id = s.donor_id
       WHERE d.email = $1
       ORDER BY s.created_at DESC`,
      [donorEmail]
    );

    const submissions = [];
    for (const sub of submissionsResult.rows) {
      const itemsResult = await pool.query(
        `SELECT category, label, quantity, confidence FROM donation_items WHERE submission_id = $1`,
        [sub.id]
      );
      const matchResult = await pool.query(
        `SELECT n.name AS ngo_name FROM matches m JOIN ngos n ON n.id = m.ngo_id WHERE m.submission_id = $1`,
        [sub.id]
      );
      submissions.push({
        ...sub,
        items: itemsResult.rows,
        ngoName: matchResult.rows[0]?.ngo_name || null
      });
    }

    res.json({ submissions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch donor submissions" });
  }
});

// POST /api/submissions
// Creates (or reuses) a donor, saves the confirmed cart, records the
// accepted NGO match, and schedules a pickup slot - all in one transaction.
//
// Body:
// {
//   donor: { name, email, phone, address },
//   items: [{ category, label, quantity, confidence }],
//   ngoId: "...",
//   pickupDate: "2026-07-10",
//   pickupSlot: "9:00 AM - 11:00 AM"
// }
router.post("/", async (req, res) => {
  console.log("POST /api/submissions called");
  const { donor, items, ngoId, pickupDate, pickupSlot } = req.body;

  if (!donor?.name || !donor?.email) {
    return res.status(400).json({ error: "donor.name and donor.email are required" });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "items must be a non-empty array" });
  }
  for (const item of items) {
    if (!VALID_CATEGORIES.includes(item.category) || !item.label || !item.quantity) {
      return res.status(400).json({ error: "each item needs a valid category, label, and quantity" });
    }
  }
  if (!ngoId || !pickupDate || !pickupSlot) {
    return res.status(400).json({ error: "ngoId, pickupDate, and pickupSlot are required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Upsert donor by email
    const donorResult = await client.query(
      `INSERT INTO donors (name, email, phone, address)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone, address = EXCLUDED.address
       RETURNING id`,
      [donor.name, donor.email, donor.phone || null, donor.address || null]
    );
    const donorId = donorResult.rows[0].id;

    // Create the submission, already scheduled since the donor picked a slot
    const submissionResult = await client.query(
      `INSERT INTO donation_submissions (donor_id, status, pickup_date, pickup_time_slot)
       VALUES ($1, 'packaging_notified', $2, $3)
       RETURNING id, created_at`,
      [donorId, pickupDate, pickupSlot]
    );
    const submissionId = submissionResult.rows[0].id;

    // Save each item
    for (const item of items) {
      await client.query(
        `INSERT INTO donation_items (submission_id, category, label, quantity, confidence)
         VALUES ($1, $2, $3, $4, $5)`,
        [submissionId, item.category, item.label, item.quantity, item.confidence ?? null]
      );
    }

    // Record the accepted match
//     await client.query(
// `
// INSERT INTO donation_status_history
// (submission_id,status,changed_by_ngo_id)
// VALUES
// ($1,'matched',$2),
// ($1,'packaging_notified',$2),
// ($1,'pickup_scheduled',$2)
// `,
// [submissionId, ngoId]
// );

    // Log the tracking history. Both stages happen together at submission
    // time in the current flow (donor picks NGO + slot in one step), but
    // recording both keeps the timeline meaningful rather than skipping
    // straight to "pickup_scheduled" with no "matched" entry before it.
    // await client.query(
    //   `INSERT INTO donation_status_history (submission_id, status, changed_by_ngo_id)
    //    VALUES ($1, 'matched', $2), ($1, 'pickup_scheduled', $2)`,
    //   [submissionId, ngoId]
    // );
    await client.query(
`
INSERT INTO donation_status_history
(submission_id,status,changed_by_ngo_id)
VALUES
($1,'matched',$2),
($1,'packaging_notified',$2)
`,
[submissionId, ngoId]
);

    const ngoResult = await client.query(`SELECT
name,
email,
phone
FROM ngos WHERE id = $1`, [ngoId]);

    await client.query("COMMIT");

    const ngo = ngoResult.rows[0];
    const packagingChecklist = generateChecklist(items);
    // Real-time push to the NGO portal, if they're currently connected -
    // the whole point of this feature: no refresh needed to see a new
    // donation show up.
    publishToNgo(ngoId, "new_match", {
      submissionId,
      donorName: donor.name,
      itemCount: items.length
    });

    // Notifications are best-effort - sent after the transaction commits so
    // a notification hiccup never rolls back a real submission.
    try {
      // const donorMsg = donorPickupConfirmation({
      //   donorName: donor.name,
      //   ngoName: ngo?.name || "the NGO",
      //   pickupDate,
      //   pickupSlot
      // });
      // await sendNotification({
      //   submissionId,
      //   recipient: donor.email,
      //   phone: donor.phone,
      //   subject: donorMsg.subject,
      //   body: donorMsg.body
      // });
       await sendPickupNotifications({
    submissionId,
    donor,
    ngo:ngo.name,
    pickupDate,
    pickupSlot,
    items,
});
await pool.query(
  `
  UPDATE donation_submissions
  SET status = 'pickup_scheduled'
  WHERE id = $1
  `,
  [submissionId]
);

await pool.query(
`
INSERT INTO donation_status_history
(submission_id, status, changed_by_ngo_id, note)
VALUES
($1, 'pickup_scheduled', $2, 'Pickup notification sent')
`,
[submissionId, ngoId]
);
// Automatically acknowledge once donation is delivered
// if (stage === "delivered") {

//   await pool.query(
//     `
//     UPDATE donation_submissions
//     SET status = 'acknowledged'
//     WHERE id = $1
//     `,
//     [id]
//   );

//   await pool.query(
//     `
//     INSERT INTO donation_status_history
//     (submission_id,status,note)
//     VALUES
//     ($1,'acknowledged','Donation successfully received by NGO')
//     `,
//     [id]
//   );

// }
      if (ngo?.email) {
        // const ngoMsg = ngoNewDonationAlert({
        //   ngoName: ngo.name,
        //   donorName: donor.name,
        //   items,
        //   pickupDate,
        //   pickupSlot
        // });
        // await sendNotification({
        //   submissionId,
        //   recipient: ngo.email,
        //   phone: ngo.phone,
        //   subject: ngoMsg.subject,
        //   body: ngoMsg.body
        // });
      }
    } catch (notifyErr) {
      console.error("Notification failed (submission still succeeded):", notifyErr);
    }

    res.status(201).json({
    submissionId,
    status: "pickup_scheduled",
    pickupDate,
    pickupSlot,
    ngoName: ngo?.name || null,
    packagingChecklist,
    createdAt: submissionResult.rows[0].created_at
});
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "23503") {
      return res.status(400).json({ error: "ngoId does not match a real NGO" });
    }
    console.error(err);
    res.status(500).json({ error: "Failed to create submission" });
  } finally {
    client.release();
  }
});

// GET /api/submissions/:id - fetch full details (for a confirmation screen or NGO dashboard later)
router.get("/:id", async (req, res) => {
  try {
    const submissionResult = await pool.query(
      `SELECT s.*, d.name AS donor_name, d.email AS donor_email, d.phone AS donor_phone
       FROM donation_submissions s
       JOIN donors d ON d.id = s.donor_id
       WHERE s.id = $1`,
      [req.params.id]
    );
    if (submissionResult.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }

    const itemsResult = await pool.query(
      `SELECT category, label, quantity, confidence FROM donation_items WHERE submission_id = $1`,
      [req.params.id]
    );

    const matchResult = await pool.query(
      `SELECT m.status, n.name AS ngo_name, n.address AS ngo_address, n.phone AS ngo_phone
       FROM matches m JOIN ngos n ON n.id = m.ngo_id
       WHERE m.submission_id = $1`,
      [req.params.id]
    );

    res.json({
      ...submissionResult.rows[0],
      items: itemsResult.rows,
      match: matchResult.rows[0] || null
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch submission" });
  }
});

const VALID_STATUSES = [
  "draft", "submitted", "matched", "packaging_notified",
  "pickup_scheduled", "collected", "delivered", "acknowledged", "cancelled"
];

// The next automatic stage a QR scan advances to, based on current status.
/** Shared helper: updates status and logs a history entry in one place. */
async function applyStatusChange(submissionId, newStatus, ngoId, note = null) {
  const current = await pool.query(`SELECT status FROM donation_submissions WHERE id = $1`, [submissionId]);
  if (current.rows.length === 0) return { notFound: true };
  if (current.rows[0].status === newStatus) return { noOp: true, status: newStatus };

  const result = await pool.query(
    `UPDATE donation_submissions SET status = $1 WHERE id = $2 RETURNING id, status`,
    [newStatus, submissionId]
  );

  await pool.query(
    `INSERT INTO donation_status_history (submission_id, status, changed_by_ngo_id, note)
     VALUES ($1, $2, $3, $4)`,
    [submissionId, newStatus, ngoId, note]
  );

  return { updated: true, status: result.rows[0].status };
}

// PATCH /api/submissions/:id/status - NGO manually sets a specific status
// (kept as a manual override/fallback for cases the QR flow doesn't cover -
// e.g. correcting a mistake, or marking 'acknowledged' after review, which
// is a judgment call rather than a physical scan event)
router.patch("/:id/status", requireNgoAuth, async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
  }

  const owns = await pool.query(`SELECT ngo_id FROM matches WHERE submission_id = $1`, [req.params.id]);
  if (owns.rows.length === 0) {
    return res.status(404).json({ error: "Submission not found" });
  }
  if (owns.rows[0].ngo_id !== req.ngo.ngoId) {
    return res.status(403).json({ error: "You don't have access to this donation" });
  }

  try {
    const result = await applyStatusChange(req.params.id, status, req.ngo.ngoId);
    if (result.notFound) return res.status(404).json({ error: "Submission not found" });
    res.json({ id: req.params.id, status: result.status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update status" });
  }
});

// GET /api/submissions/:id/tracking - full timeline for the "real tracking" view
router.get("/:id/tracking", async (req, res) => {
  try {
    const submissionResult = await pool.query(
      `SELECT s.id, s.status, s.pickup_date, s.pickup_time_slot, s.created_at,
              d.name AS donor_name
       FROM donation_submissions s
       JOIN donors d ON d.id = s.donor_id
       WHERE s.id = $1`,
      [req.params.id]
    );
    if (submissionResult.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }

    const historyResult = await pool.query(
      `SELECT h.status, h.changed_at, h.note, n.name AS changed_by_ngo_name
       FROM donation_status_history h
       LEFT JOIN ngos n ON n.id = h.changed_by_ngo_id
       WHERE h.submission_id = $1
       ORDER BY h.changed_at ASC`,
      [req.params.id]
    );

    const matchResult = await pool.query(
      `SELECT n.name AS ngo_name FROM matches m JOIN ngos n ON n.id = m.ngo_id WHERE m.submission_id = $1`,
      [req.params.id]
    );

    res.json({
      submission: submissionResult.rows[0],
      ngoName: matchResult.rows[0]?.ngo_name || null,
      history: historyResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch tracking history" });
  }
});

// ---------- Automatic QR-based check-in ----------
// Two physical scan points: "collected" (volunteer picks up at the donor's
// location) and "delivered" (items arrive at the NGO). Scanning either QR
// code hits the public check-in endpoint below and auto-advances status -
// no login, no manual dropdown, just a phone camera at the actual moment
// it happens.

const SCAN_STAGES = {
  collected: { allowedFrom: ["matched", "packaging_notified", "pickup_scheduled"] },
  delivered: { allowedFrom: ["collected"] }
};

// GET /api/submissions/:id/qrcode/:stage - PNG image of the scannable QR code
router.get("/:id/qrcode/:stage", async (req, res) => {
  const { id, stage } = req.params;
  if (!SCAN_STAGES[stage]) {
    return res.status(400).json({ error: `stage must be one of: ${Object.keys(SCAN_STAGES).join(", ")}` });
  }

  try {
    const result = await pool.query(`SELECT scan_token FROM donation_submissions WHERE id = $1`, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }
    const scanToken = result.rows[0].scan_token;
    const scanUrl = `${NGO_PORTAL_URL}/scan/${id}/${stage}?token=${scanToken}`;

    const pngBuffer = await QRCode.toBuffer(scanUrl, { width: 300, margin: 2 });
    res.set("Content-Type", "image/png");
    res.send(pngBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to generate QR code" });
  }
});

// GET /api/submissions/:id/checkin/:stage?token=... - the actual scan action.
// Public on purpose (a volunteer scanning at a doorstep isn't logged into
// anything) - security comes from the opaque scan_token, not from auth.
router.get("/:id/checkin/:stage", async (req, res) => {
  const { id, stage } = req.params;
  const { token } = req.query;

  const stageConfig = SCAN_STAGES[stage];
  if (!stageConfig) {
    return res.status(400).json({ error: `stage must be one of: ${Object.keys(SCAN_STAGES).join(", ")}` });
  }
  if (!token) {
    return res.status(400).json({ error: "Missing scan token" });
  }

  try {
    const result = await pool.query(
      `SELECT status, scan_token FROM donation_submissions WHERE id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }

    const submission = result.rows[0];
//     await sendPickupNotifications({
//     submissionId: submission.id,

//     donor: {
//         name: donor_name,
//         email: donor_email,
//         phone: donor_phone
//     },

//     ngo: matchedNgo.ngo_name,

//     pickupDate: pickup_date,
//     pickupSlot: pickup_slot
// });
    if (submission.scan_token !== token) {
      return res.status(403).json({ error: "Invalid scan token" });
    }

    if (submission.status === stage) {
      return res.json({ ok: true, status: stage, alreadyDone: true });
    }
    if (!stageConfig.allowedFrom.includes(submission.status)) {
      return res.status(409).json({
        error: `Can't mark as '${stage}' from current status '${submission.status}'`
      });
    }

    await pool.query(`UPDATE donation_submissions SET status = $1 WHERE id = $2`, [stage, id]);
    await pool.query(
      `INSERT INTO donation_status_history (submission_id, status, note)
       VALUES ($1, $2, 'Auto-advanced via QR scan check-in')`,
      [id, stage]
    );
if (stage === "delivered") {

  await pool.query(
    `
    UPDATE donation_submissions
    SET status = 'acknowledged'
    WHERE id = $1
    `,
    [id]
  );

  await pool.query(
    `
    INSERT INTO donation_status_history
    (submission_id,status,note)
    VALUES
    ($1,'acknowledged','Donation successfully received by NGO')
    `,
    [id]
  );

}
    res.json({ ok: true, status: stage, alreadyDone: false });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Check-in failed" });
  }
});

export default router;
