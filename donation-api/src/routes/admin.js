import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";

const router = Router();

const JWT_SECRET = process.env.ADMIN_JWT_SECRET || "dev-only-secret-change-me";
const TOKEN_EXPIRY = "8h";

// POST /api/admin/login
// Body: { username, password }
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "username and password are required" });
  }

  try {
    const result = await pool.query("SELECT id, username, password_hash FROM admins WHERE username = $1", [username]);
    const admin = result.rows[0];
    if (!admin) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const token = jwt.sign({ adminId: admin.id, username: admin.username }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
    res.json({ token, username: admin.username });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

// Middleware: protects every route registered after this one in this router.
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Missing admin token" });
  }
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired admin token" });
  }
}

router.use(requireAdmin);

// GET /api/admin/donations
// Every submission on the platform, across every donor and NGO -
// the admin's read-only overview.
router.get("/donations", async (req, res) => {
  try {
    const submissionsResult = await pool.query(
      `SELECT s.id, s.status, s.pickup_date, s.pickup_time_slot, s.created_at,
              d.name AS donor_name, d.email AS donor_email
       FROM donation_submissions s
       JOIN donors d ON d.id = s.donor_id
       ORDER BY s.created_at DESC`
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
    res.status(500).json({ error: "Failed to fetch donations overview" });
  }
});

// GET /api/admin/ngos
// Every NGO on the platform with how much demand/match activity they have.
router.get("/ngos", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         n.id, n.name, n.email, n.phone, n.address, n.verified, n.created_at,
         COUNT(DISTINCT d.id) AS demand_count,
         COUNT(DISTINCT m.id) AS match_count
       FROM ngos n
       LEFT JOIN ngo_demands d ON d.ngo_id = n.id
       LEFT JOIN matches m ON m.ngo_id = n.id
       GROUP BY n.id
       ORDER BY n.created_at DESC`
    );
    res.json({ ngos: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch NGOs overview" });
  }
});

// PATCH /api/admin/ngos/:id/verify
// Body: { verified: true | false }
// Approving an NGO here is what makes their demands eligible for matching -
// see the `n.verified = true` filter in routes/demands.js and routes/match.js.
router.patch("/ngos/:id/verify", async (req, res) => {
  const { verified } = req.body;
  if (typeof verified !== "boolean") {
    return res.status(400).json({ error: "verified must be true or false" });
  }

  try {
    const result = await pool.query(
      `UPDATE ngos SET verified = $1 WHERE id = $2 RETURNING id, name, verified`,
      [verified, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "NGO not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update NGO verification status" });
  }
});

// DELETE /api/admin/ngos/:id
// Removes an NGO entirely. This cascades to their demand registry entries
// and any matches (see the ON DELETE CASCADE foreign keys in the schema),
// so donation history tied to them will lose its NGO reference - donors'
// past submissions stay, just without a linked NGO name.
router.delete("/ngos/:id", async (req, res) => {
  try {
    const result = await pool.query(`DELETE FROM ngos WHERE id = $1 RETURNING id, name`, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "NGO not found" });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete NGO" });
  }
});

// GET /api/admin/health
// Checks the pieces of the platform this API can actually see: itself,
// the database, and (if configured) the YOLOv8 detection service.
router.get("/health", async (req, res) => {
  const checks = {
    api: { status: "ok" },
    database: { status: "unknown" },
    detectionService: { status: "unknown" }
  };

  try {
    const start = Date.now();
    await pool.query("SELECT 1");
    checks.database = { status: "ok", latencyMs: Date.now() - start };
  } catch (err) {
    checks.database = { status: "error", detail: err.message || String(err) };
  }

  const detectionUrl = process.env.DETECTION_SERVICE_URL || "http://localhost:8000";
  try {
    const start = Date.now();
    const resp = await fetch(`${detectionUrl}/health`, { signal: AbortSignal.timeout(3000) });
    const body = await resp.json().catch(() => ({}));
    checks.detectionService = {
      status: resp.ok && body.model_loaded ? "ok" : "degraded",
      modelLoaded: body.model_loaded ?? null,
      latencyMs: Date.now() - start,
      url: detectionUrl
    };
  } catch (err) {
    checks.detectionService = {
      status: "unreachable",
      detail: err.message || String(err),
      url: detectionUrl
    };
  }

  const overall = Object.values(checks).every((c) => c.status === "ok") ? "ok" : "degraded";
  res.json({ status: overall, checks, checkedAt: new Date().toISOString() });
});

// GET /api/admin/metrics
// Platform-wide impact numbers for the admin dashboard.
router.get("/metrics", async (req, res) => {
  try {
    const [
      donorCount,
      ngoCounts,
      submissionsByStatus,
      itemsByCategory,
      completedItemsTotal,
      notificationCount
    ] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM donors`),
      pool.query(
        `SELECT COUNT(*) FILTER (WHERE verified) ::int AS verified,
                COUNT(*) FILTER (WHERE NOT verified) ::int AS pending
         FROM ngos`
      ),
      pool.query(
        `SELECT status, COUNT(*)::int AS count FROM donation_submissions GROUP BY status`
      ),
      pool.query(
        `SELECT category, COALESCE(SUM(quantity), 0)::int AS quantity
         FROM donation_items GROUP BY category ORDER BY quantity DESC`
      ),
      pool.query(
        `SELECT COALESCE(SUM(i.quantity), 0)::int AS quantity
         FROM donation_items i
         JOIN donation_submissions s ON s.id = i.submission_id
         WHERE s.status IN ('collected', 'delivered', 'acknowledged')`
      ),
      pool.query(`SELECT COUNT(*)::int AS count FROM notifications`)
    ]);

    res.json({
      totalDonors: donorCount.rows[0].count,
      ngos: { verified: ngoCounts.rows[0].verified, pending: ngoCounts.rows[0].pending },
      submissionsByStatus: submissionsByStatus.rows,
      itemsByCategory: itemsByCategory.rows,
      itemsCompletedTotal: completedItemsTotal.rows[0].quantity,
      notificationsSent: notificationCount.rows[0].count
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch impact metrics" });
  }
});

export default router;
