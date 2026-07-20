-- ============================================================
-- Migration: donation status tracking history
-- Powers a real timeline view (not just "current status") - every
-- time a submission's status changes, a row gets logged here with
-- when it happened and (if applicable) which NGO made the change.
-- ============================================================

CREATE TABLE donation_status_history (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id     UUID NOT NULL REFERENCES donation_submissions(id) ON DELETE CASCADE,
  status            submission_status NOT NULL,
  changed_by_ngo_id UUID REFERENCES ngos(id) ON DELETE SET NULL,
  note              TEXT,
  changed_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_status_history_submission ON donation_status_history(submission_id, changed_at);

-- Backfill: give every existing submission a single history entry at its
-- current status, so old donations still show *something* on the tracker
-- instead of an empty timeline. New status changes from here on will log
-- properly as they happen.
INSERT INTO donation_status_history (submission_id, status, changed_at)
SELECT id, status, created_at FROM donation_submissions;
