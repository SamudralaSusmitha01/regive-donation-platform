import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

router.get("/dashboard", async (req, res) => {
  try {
    const [
      donors,
      ngos,
      donations,
      completed,
      waiting,
      categories,
      monthly
    ] = await Promise.all([

      pool.query("SELECT COUNT(*) FROM donors"),

      pool.query("SELECT COUNT(*) FROM ngos"),

      pool.query("SELECT COUNT(*) FROM donation_submissions"),

      pool.query(`
        SELECT COUNT(*)
        FROM donation_submissions
        WHERE status='delivered'
      `),

      pool.query(`
        SELECT COUNT(*)
        FROM donation_submissions
        WHERE status='waiting_list'
      `),

      pool.query(`
        SELECT
          category,
          SUM(quantity) AS quantity
        FROM donation_items
        GROUP BY category
        ORDER BY quantity DESC
      `),

      pool.query(`
        SELECT
          TO_CHAR(created_at,'Mon') AS month,
          COUNT(*) AS donations
        FROM donation_submissions
        GROUP BY month,
                 DATE_TRUNC('month',created_at)
        ORDER BY DATE_TRUNC('month',created_at)
      `)

    ]);

    res.json({

      summary: {
        totalDonors: Number(donors.rows[0].count),
        totalNGOs: Number(ngos.rows[0].count),
        totalDonations: Number(donations.rows[0].count),
        completedDonations: Number(completed.rows[0].count),
        waitingList: Number(waiting.rows[0].count)
      },

      categoryDistribution: categories.rows,

      monthlyDonations: monthly.rows

    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Failed to load analytics"
    });

  }
});

export default router;