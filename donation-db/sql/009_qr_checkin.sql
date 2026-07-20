-- ============================================================
-- Migration: QR-based automatic check-in
-- Each donation gets an opaque scan token (separate from its id, so
-- the QR codes can be handed to a volunteer/donor without exposing
-- anything sensitive). Scanning at pickup/delivery hits a public
-- check-in endpoint that validates the token and auto-advances the
-- status - no manual dropdown, no login required to scan.
-- ============================================================

ALTER TABLE donation_submissions
  ADD COLUMN IF NOT EXISTS scan_token UUID NOT NULL DEFAULT uuid_generate_v4();

CREATE UNIQUE INDEX IF NOT EXISTS idx_donation_submissions_scan_token ON donation_submissions(scan_token);
