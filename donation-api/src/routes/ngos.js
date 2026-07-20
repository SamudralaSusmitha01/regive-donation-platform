import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../db.js";
import { signNgoToken, verifyNgoToken } from "../lib/ngoAuth.js";
import { subscribe, unsubscribe } from "../lib/ngoEvents.js";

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
    const result = await pool.query(
      `SELECT id, name, email, phone, address, latitude, longitude, verified, created_at
       FROM ngos WHERE id = $1`,
      [req.params.id]
    );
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
  const { name, email, phone, address, latitude, longitude, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email, and password are required" });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO ngos (name, email, phone, address, latitude, longitude, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, email, phone, address, latitude, longitude, verified, created_at`,
      [name, email, phone || null, address || null, latitude || null, longitude || null, passwordHash]
    );
    const ngo = result.rows[0];
    const token = signNgoToken(ngo);
    res.status(201).json({ ngo, token });
  } catch (err) {
    if (err.code === "23505") {
      // unique_violation - duplicate email
      return res.status(409).json({ error: "An NGO with this email is already registered" });
    }
    console.error(err);
    res.status(500).json({ error: "Failed to register NGO" });
  }
});

// POST /api/ngos/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  try {
    const result = await pool.query(
      `SELECT id, name, email, phone, address, latitude, longitude, verified, created_at, password_hash
       FROM ngos WHERE email = $1`,
      [email]
    );
    const ngo = result.rows[0];
    if (!ngo || !ngo.password_hash) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, ngo.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    delete ngo.password_hash;
    const token = signNgoToken(ngo);
    res.json({ ngo, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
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

// GET /api/ngos/:id/events - Server-Sent Events stream for live push updates
// (new donation matched, etc). EventSource can't send an Authorization
// header, so the token travels as a query param instead and gets verified
// manually here rather than via the usual requireNgoAuth middleware.
router.get("/:id/events", (req, res) => {
  const { token } = req.query;
  if (!token) {
    return res.status(401).json({ error: "Missing token" });
  }

  let payload;
  try {
    payload = verifyNgoToken(token);
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
  if (payload.ngoId !== req.params.id) {
    return res.status(403).json({ error: "You don't have access to this organization's events" });
  }

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive"
  });
  res.flushHeaders?.();

  subscribe(req.params.id, res);
  res.write(`event: connected\ndata: {}\n\n`);

  // Keep the connection alive through proxies/idle timeouts.
  const keepAlive = setInterval(() => res.write(": ping\n\n"), 25000);

  req.on("close", () => {
    clearInterval(keepAlive);
    unsubscribe(req.params.id, res);
  });
});

export default router;
