import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET all notifications
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM notifications
      ORDER BY id DESC
      LIMIT 100
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Failed to fetch notifications",
    });
  }
});

export default router;