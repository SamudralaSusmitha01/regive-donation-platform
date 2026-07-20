-- ============================================================
-- Migration: NGO portal upgrade
--   1. Real login for NGOs (hashed password, same pattern as admins)
--   2. Track whether a demand is still open or has been fulfilled,
--      so the portal can show "Needs" vs "Completed needs"
-- ============================================================

ALTER TABLE ngos
  ADD COLUMN IF NOT EXISTS password_hash TEXT;

ALTER TABLE ngo_demands
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'fulfilled')),
  ADD COLUMN IF NOT EXISTS fulfilled_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_ngo_demands_status ON ngo_demands(ngo_id, status);
