import { Router } from "express";
import { pool } from "../db.js";
import { sendNotification, donorPickupConfirmation, ngoNewDonationAlert, waitlistConfirmation } from "../lib/notifications.js";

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

    for (const item of items) {
      await client.query(
        `INSERT INTO donation_items (submission_id, category, label, quantity, confidence)
         VALUES ($1, $2, $3, $4, $5)`,
        [submissionId, item.category, item.label, item.quantity, item.confidence ?? null]
      );
    }

    await client.query("COMMIT");

    try {
      const msg = waitlistConfirmation({ donorName: donor.name, items });
      await sendNotification({
        submissionId,
        recipient: donor.email,
        subject: msg.subject,
        body: msg.body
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
       VALUES ($1, 'pickup_scheduled', $2, $3)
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
    await client.query(
      `INSERT INTO matches (submission_id, ngo_id, status) VALUES ($1, $2, 'accepted')`,
      [submissionId, ngoId]
    );

    const ngoResult = await client.query(`SELECT name, email FROM ngos WHERE id = $1`, [ngoId]);

    await client.query("COMMIT");

    const ngo = ngoResult.rows[0];

    // Notifications are best-effort - sent after the transaction commits so
    // a notification hiccup never rolls back a real submission.
    try {
      const donorMsg = donorPickupConfirmation({
        donorName: donor.name,
        ngoName: ngo?.name || "the NGO",
        pickupDate,
        pickupSlot
      });
      await sendNotification({
        submissionId,
        recipient: donor.email,
        subject: donorMsg.subject,
        body: donorMsg.body
      });

      if (ngo?.email) {
        const ngoMsg = ngoNewDonationAlert({
          ngoName: ngo.name,
          donorName: donor.name,
          items,
          pickupDate,
          pickupSlot
        });
        await sendNotification({
          submissionId,
          recipient: ngo.email,
          subject: ngoMsg.subject,
          body: ngoMsg.body
        });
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

// PATCH /api/submissions/:id/status - NGO/donor updates workflow status
router.patch("/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
  }
  try {
    const result = await pool.query(
      `UPDATE donation_submissions SET status = $1 WHERE id = $2 RETURNING id, status`,
      [status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update status" });
  }
});

export default router;
