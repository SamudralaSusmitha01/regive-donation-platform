-- ============================================================
-- AI-Based Donation Management System — core schema (Module 1)
-- Tenant model: each NGO is a tenant. Demand records and matches
-- are scoped by ngo_id. Donors and their submissions are shared
-- across the whole platform (a donor can match with any NGO).
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------- Item taxonomy (kept simple, matches the detection model's categories) ----------
CREATE TYPE item_category AS ENUM (
  'clothing', 'food', 'books', 'electronics', 'furniture', 'utensils', 'other'
);

CREATE TYPE submission_status AS ENUM (
  'draft', 'submitted', 'matched', 'packaging_notified',
  'pickup_scheduled', 'collected', 'delivered', 'acknowledged', 'cancelled'
);

CREATE TYPE demand_priority AS ENUM ('low', 'medium', 'high', 'urgent');

-- ---------- Donors ----------
CREATE TABLE donors (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  phone         TEXT,
  address       TEXT,
  latitude      DOUBLE PRECISION,
  longitude     DOUBLE PRECISION,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- NGOs (tenants) ----------
CREATE TABLE ngos (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  phone         TEXT,
  address       TEXT,
  latitude      DOUBLE PRECISION,
  longitude     DOUBLE PRECISION,
  verified      BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Donation submissions (one "cart" from the camera capture + item cart UI) ----------
CREATE TABLE donation_submissions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  donor_id      UUID NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
  status        submission_status NOT NULL DEFAULT 'draft',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Individual items within a submission ----------
CREATE TABLE donation_items (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id     UUID NOT NULL REFERENCES donation_submissions(id) ON DELETE CASCADE,
  category          item_category NOT NULL,
  label             TEXT NOT NULL,
  quantity          INTEGER NOT NULL CHECK (quantity > 0),
  confidence        NUMERIC(4,3),         -- null when the donor added it manually
  source_photo_url  TEXT,                 -- where the captured photo is stored (S3/GCS key, etc.)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- NGO demand registry (tenant-scoped) ----------
CREATE TABLE ngo_demands (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ngo_id        UUID NOT NULL REFERENCES ngos(id) ON DELETE CASCADE,
  category      item_category NOT NULL,
  item_label    TEXT NOT NULL,
  quantity_needed INTEGER NOT NULL CHECK (quantity_needed > 0),
  priority      demand_priority NOT NULL DEFAULT 'medium',
  expiry_date   DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Matches (produced by Module 2's matching engine; table lives here so FKs are ready) ----------
CREATE TABLE matches (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id   UUID NOT NULL REFERENCES donation_submissions(id) ON DELETE CASCADE,
  ngo_id          UUID NOT NULL REFERENCES ngos(id) ON DELETE CASCADE,
  match_score     NUMERIC(5,2),
  status          TEXT NOT NULL DEFAULT 'proposed', -- proposed | accepted | declined
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Indexes for the lookups the app will actually do ----------
CREATE INDEX idx_donation_items_submission ON donation_items(submission_id);
CREATE INDEX idx_ngo_demands_ngo ON ngo_demands(ngo_id);
CREATE INDEX idx_ngo_demands_category ON ngo_demands(category);
CREATE INDEX idx_matches_submission ON matches(submission_id);
CREATE INDEX idx_matches_ngo ON matches(ngo_id);
CREATE INDEX idx_submissions_donor ON donation_submissions(donor_id);
CREATE INDEX idx_submissions_status ON donation_submissions(status);

-- ---------- Keep updated_at fresh ----------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON donation_submissions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_demands_updated_at
  BEFORE UPDATE ON ngo_demands
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
