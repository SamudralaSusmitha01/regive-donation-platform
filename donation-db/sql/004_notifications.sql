-- ============================================================
-- Migration: notifications log (Module 3, Weeks 5-6)
-- Every notification the platform "sends" is recorded here so it's
-- visible for demo/admin purposes, even while sending is simulated.
-- ============================================================

CREATE TYPE notification_channel AS ENUM ('email', 'sms', 'whatsapp');

CREATE TABLE notifications (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id UUID REFERENCES donation_submissions(id) ON DELETE CASCADE,
  channel       notification_channel NOT NULL DEFAULT 'email',
  recipient     TEXT NOT NULL,
  subject       TEXT,
  body          TEXT NOT NULL,
  sent_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_submission ON notifications(submission_id);
