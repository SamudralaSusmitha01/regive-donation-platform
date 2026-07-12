import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /api/ngos - list all NGOs
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, phone, address, latitude, longitude, verified, created_at
       FROM ngos ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch NGOs" });
  }
});

// GET /api/ngos/:id - single NGO
router.get("/:id", async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM ngos WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "NGO not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch NGO" });
  }
});

// POST /api/ngos - register a new NGO
router.post("/", async (req, res) => {
  const { name, email, phone, address, latitude, longitude } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: "name and email are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO ngos (name, email, phone, address, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, email, phone || null, address || null, latitude || null, longitude || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      // unique_violation - duplicate email
      return res.status(409).json({ error: "An NGO with this email is already registered" });
    }
    console.error(err);
    res.status(500).json({ error: "Failed to register NGO" });
  }
});

// GET /api/ngos/:id/matches - incoming matched donations for this NGO
router.get("/:id/matches", async (req, res) => {
  try {
    const matchesResult = await pool.query(
      `SELECT m.id AS match_id, m.status AS match_status, m.created_at AS matched_at,
              s.id AS submission_id, s.status AS submission_status, s.pickup_date, s.pickup_time_slot,
              d.name AS donor_name, d.phone AS donor_phone, d.email AS donor_email, d.address AS donor_address
       FROM matches m
       JOIN donation_submissions s ON s.id = m.submission_id
       JOIN donors d ON d.id = s.donor_id
       WHERE m.ngo_id = $1
       ORDER BY m.created_at DESC`,
      [req.params.id]
    );

    const matches = matchesResult.rows;
    if (matches.length === 0) return res.json([]);

    const submissionIds = matches.map((m) => m.submission_id);
    const itemsResult = await pool.query(
      `SELECT submission_id, category, label, quantity, confidence
       FROM donation_items WHERE submission_id = ANY($1::uuid[])`,
      [submissionIds]
    );

    const itemsBySubmission = new Map();
    for (const item of itemsResult.rows) {
      if (!itemsBySubmission.has(item.submission_id)) itemsBySubmission.set(item.submission_id, []);
      itemsBySubmission.get(item.submission_id).push(item);
    }

    const enriched = matches.map((m) => ({
      ...m,
      items: itemsBySubmission.get(m.submission_id) || []
    }));

    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch NGO's matches" });
  }
});

export default router;
