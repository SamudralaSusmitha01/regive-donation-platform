import { Router } from "express";
import { pool } from "../db.js";
import { requireNgoAuth, requireOwnNgo } from "../lib/ngoAuth.js";

const router = Router();

const VALID_CATEGORIES = ["clothing", "food", "books", "electronics", "furniture", "utensils", "other"];
const VALID_PRIORITIES = ["low", "medium", "high", "urgent"];

// GET /api/demands - all open demands across all NGOs (this is what the
// matching engine in Step 2 will query against).
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.*, n.name AS ngo_name, n.latitude AS ngo_latitude, n.longitude AS ngo_longitude
       FROM ngo_demands d
       JOIN ngos n ON n.id = d.ngo_id
       WHERE d.status = 'open'
         AND (d.expiry_date IS NULL OR d.expiry_date >= CURRENT_DATE)
       ORDER BY d.priority DESC, d.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch demands" });
  }
});

// GET /api/demands/ngo/:ngoId - one NGO's open needs
router.get("/ngo/:ngoId", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM ngo_demands WHERE ngo_id = $1 AND status = 'open' ORDER BY priority DESC, created_at DESC`,
      [req.params.ngoId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch NGO's demands" });
  }
});

// GET /api/demands/ngo/:ngoId/completed - one NGO's fulfilled needs
router.get("/ngo/:ngoId/completed", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM ngo_demands WHERE ngo_id = $1 AND status = 'fulfilled' ORDER BY fulfilled_at DESC`,
      [req.params.ngoId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch NGO's completed needs" });
  }
});

// GET /api/demands/ngo/:ngoId/stats - counts for the dashboard
router.get("/ngo/:ngoId/stats", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'open') AS open_count,
         COUNT(*) FILTER (WHERE status = 'open' AND priority = 'urgent') AS urgent_count,
         COUNT(*) FILTER (WHERE status = 'fulfilled') AS completed_count
       FROM ngo_demands WHERE ngo_id = $1`,
      [req.params.ngoId]
    );
    const matchResult = await pool.query(
      `SELECT COUNT(*) AS pending_donations
       FROM matches m
       JOIN donation_submissions s ON s.id = m.submission_id
       WHERE m.ngo_id = $1 AND s.status NOT IN ('delivered', 'acknowledged', 'cancelled')`,
      [req.params.ngoId]
    );
    res.json({
      openNeeds: Number(result.rows[0].open_count),
      urgentNeeds: Number(result.rows[0].urgent_count),
      completedNeeds: Number(result.rows[0].completed_count),
      pendingDonations: Number(matchResult.rows[0].pending_donations)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
});

// POST /api/demands - NGO adds a new demand
router.post("/", requireNgoAuth, async (req, res) => {
  const { ngo_id, category, item_label, quantity_needed, priority, expiry_date } = req.body;

  if (!ngo_id || !category || !item_label || !quantity_needed) {
    return res.status(400).json({ error: "ngo_id, category, item_label, and quantity_needed are required" });
  }
  if (ngo_id !== req.ngo.ngoId) {
    return res.status(403).json({ error: "You don't have access to this organization's data" });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(", ")}` });
  }
  if (priority && !VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of: ${VALID_PRIORITIES.join(", ")}` });
  }
  if (quantity_needed <= 0) {
    return res.status(400).json({ error: "quantity_needed must be greater than 0" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO ngo_demands (ngo_id, category, item_label, quantity_needed, priority, expiry_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [ngo_id, category, item_label, quantity_needed, priority || "medium", expiry_date || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === "23503") {
      // foreign_key_violation
      return res.status(400).json({ error: "No NGO exists with that ngo_id" });
    }
    console.error(err);
    res.status(500).json({ error: "Failed to create demand" });
  }
});

// PATCH /api/demands/:id - edit a demand (e.g. quantity still needed, priority)
router.patch("/:id", requireNgoAuth, async (req, res) => {
  const owns = await pool.query(`SELECT ngo_id FROM ngo_demands WHERE id = $1`, [req.params.id]);
  if (owns.rows.length === 0) {
    return res.status(404).json({ error: "Demand not found" });
  }
  if (owns.rows[0].ngo_id !== req.ngo.ngoId) {
    return res.status(403).json({ error: "You don't have access to this organization's data" });
  }

  const { category, item_label, quantity_needed, priority, expiry_date } = req.body;

  const fields = [];
  const values = [];
  let idx = 1;

  if (category !== undefined) {
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(", ")}` });
    }
    fields.push(`category = $${idx++}`);
    values.push(category);
  }
  if (item_label !== undefined) {
    fields.push(`item_label = $${idx++}`);
    values.push(item_label);
  }
  if (quantity_needed !== undefined) {
    if (quantity_needed <= 0) {
      return res.status(400).json({ error: "quantity_needed must be greater than 0" });
    }
    fields.push(`quantity_needed = $${idx++}`);
    values.push(quantity_needed);
  }
  if (priority !== undefined) {
    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: `priority must be one of: ${VALID_PRIORITIES.join(", ")}` });
    }
    fields.push(`priority = $${idx++}`);
    values.push(priority);
  }
  if (expiry_date !== undefined) {
    fields.push(`expiry_date = $${idx++}`);
    values.push(expiry_date);
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: "No fields to update were provided" });
  }

  values.push(req.params.id);

  try {
    const result = await pool.query(
      `UPDATE ngo_demands SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Demand not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update demand" });
  }
});

// DELETE /api/demands/:id - remove a demand entirely
router.delete("/:id", requireNgoAuth, async (req, res) => {
  const owns = await pool.query(`SELECT ngo_id FROM ngo_demands WHERE id = $1`, [req.params.id]);
  if (owns.rows.length === 0) {
    return res.status(404).json({ error: "Demand not found" });
  }
  if (owns.rows[0].ngo_id !== req.ngo.ngoId) {
    return res.status(403).json({ error: "You don't have access to this organization's data" });
  }

  try {
    const result = await pool.query(`DELETE FROM ngo_demands WHERE id = $1 RETURNING id`, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Demand not found" });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete demand" });
  }
});

// PATCH /api/demands/:id/fulfill - mark a need as fully met
router.patch("/:id/fulfill", requireNgoAuth, async (req, res) => {
  const owns = await pool.query(`SELECT ngo_id FROM ngo_demands WHERE id = $1`, [req.params.id]);
  if (owns.rows.length === 0) {
    return res.status(404).json({ error: "Demand not found" });
  }
  if (owns.rows[0].ngo_id !== req.ngo.ngoId) {
    return res.status(403).json({ error: "You don't have access to this organization's data" });
  }

  try {
    const result = await pool.query(
      `UPDATE ngo_demands SET status = 'fulfilled', fulfilled_at = now() WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to mark need as completed" });
  }
});

// PATCH /api/demands/:id/reopen - move a completed need back to open
router.patch("/:id/reopen", requireNgoAuth, async (req, res) => {
  const owns = await pool.query(`SELECT ngo_id FROM ngo_demands WHERE id = $1`, [req.params.id]);
  if (owns.rows.length === 0) {
    return res.status(404).json({ error: "Demand not found" });
  }
  if (owns.rows[0].ngo_id !== req.ngo.ngoId) {
    return res.status(403).json({ error: "You don't have access to this organization's data" });
  }

  try {
    const result = await pool.query(
      `UPDATE ngo_demands SET status = 'open', fulfilled_at = NULL WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to reopen need" });
  }
});

export default router;
