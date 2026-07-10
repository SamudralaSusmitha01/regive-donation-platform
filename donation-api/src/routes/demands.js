import { Router } from "express";
import { pool } from "../db.js";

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
       WHERE d.expiry_date IS NULL OR d.expiry_date >= CURRENT_DATE
       ORDER BY d.priority DESC, d.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch demands" });
  }
});

// GET /api/ngos/:ngoId/demands - one NGO's demand registry
router.get("/ngo/:ngoId", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM ngo_demands WHERE ngo_id = $1 ORDER BY priority DESC, created_at DESC`,
      [req.params.ngoId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch NGO's demands" });
  }
});

// POST /api/demands - NGO adds a new demand
router.post("/", async (req, res) => {
  const { ngo_id, category, item_label, quantity_needed, priority, expiry_date } = req.body;

  if (!ngo_id || !category || !item_label || !quantity_needed) {
    return res.status(400).json({ error: "ngo_id, category, item_label, and quantity_needed are required" });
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
router.patch("/:id", async (req, res) => {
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

// DELETE /api/demands/:id - remove a demand (e.g. need has been fulfilled)
router.delete("/:id", async (req, res) => {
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

export default router;
