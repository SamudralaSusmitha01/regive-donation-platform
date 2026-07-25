import { Router } from "express";
import { pool } from "../db.js";
import { matchCartToNgos } from "../lib/matchingEngine.js";

const router = Router();

// POST /api/match
// Body: { items: [{ category, label, quantity }], donorLocation?: { latitude, longitude } }
// Returns ranked NGOs with a transparent breakdown of why each matched.
router.post("/", async (req, res) => {
  console.log("========== MATCH API ==========");

  const { items, donorLocation } = req.body;

  console.log("Request Body:");
  console.log(req.body);

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: "items must be a non-empty array",
    });
  }

  for (const item of items) {
    if (!item.category || !item.label || !item.quantity) {
      return res.status(400).json({
        error: "each item needs category, label, and quantity",
      });
    }
  }

  try {
    console.log("Fetching NGO demands from database...");

    const demandsResult = await pool.query(`
      SELECT
        d.*,
        n.name AS ngo_name,
        n.latitude AS ngo_latitude,
        n.longitude AS ngo_longitude
      FROM ngo_demands d
      JOIN ngos n
        ON n.id = d.ngo_id
      WHERE d.status = 'open'
        AND (
          d.expiry_date IS NULL
          OR d.expiry_date >= CURRENT_DATE
        )
    `);

    console.log("NGO Demands Found:", demandsResult.rows.length);

    console.log("Calling Matching Engine...");

    const ranked = await matchCartToNgos(
      items,
      demandsResult.rows,
      donorLocation || null
    );

    console.log("Matching completed successfully.");
    console.log("Matches Found:", ranked.length);

    res.json({
      matches: ranked,
    });
  } catch (err) {
    console.error("========== MATCH ERROR ==========");
    console.error(err);

    res.status(500).json({
      error: err.message || "Failed to run matching",
    });
  }
});

export default router;