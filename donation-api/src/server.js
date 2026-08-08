import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./db.js";
import ngosRouter from "./routes/ngos.js";
import demandsRouter from "./routes/demands.js";
import matchRouter from "./routes/match.js";
import submissionsRouter from "./routes/submissions.js";
import notificationsRouter from "./routes/notifications.js";
import adminRouter from "./routes/admin.js";
import statusRouter from "./routes/status.js";
import analyticsRouter from "./routes/analytics.js";
import donorRouter from "./routes/donor.js";
import profileRouter from "./routes/profile.js";
import settingsRouter from "./routes/settings.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
const db = await pool.query("SELECT current_database()");
console.log("DATABASE:", db.rows[0].current_database);

const cols = await pool.query(`
SELECT column_name
FROM information_schema.columns
WHERE table_name='notifications'
`);

console.log("Notifications Columns:", cols.rows);

// Simple health check - also confirms the DB connection is alive.
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", db: "connected" });
  } catch (err) {
    console.error("Health check DB error:", err);
    res.status(500).json({
      status: "error",
      db: "unreachable",
      detail: err.message || err.code || String(err)
    });
  }
});
app.use("/api/settings",settingsRouter);
app.use("/api/profile",profileRouter);
app.use("/api/donor", donorRouter);
app.use("/api/ngos", ngosRouter);
app.use("/api/demands", demandsRouter);
app.use("/api/match", matchRouter);
app.use("/api/submissions", submissionsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/admin", adminRouter);
app.use("/api/status", statusRouter);
app.use("/api/analytics", analyticsRouter);
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Donation API listening on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
