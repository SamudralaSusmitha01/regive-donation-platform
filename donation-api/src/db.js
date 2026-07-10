import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const isNeon = (process.env.DATABASE_URL || "").includes("neon.tech");

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Neon requires SSL. Some Node/Windows setups don't negotiate this
  // cleanly from the "sslmode=require" query param alone, so we set it
  // explicitly here. rejectUnauthorized: false is fine for a dev/student
  // project talking to Neon's managed endpoint - don't use this pattern
  // for a real production database with sensitive data.
  ssl: isNeon ? { rejectUnauthorized: false } : false
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle database client", err);
});
