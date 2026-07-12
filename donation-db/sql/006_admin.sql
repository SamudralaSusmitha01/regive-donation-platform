-- ============================================================
-- Migration: admin panel (single admin account, real hashed password)
-- ============================================================

CREATE TABLE admins (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username       TEXT UNIQUE NOT NULL,
  password_hash  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seeded default admin: username "admin", password "changeme123"
-- Change this password once you're past the demo/grading stage -
-- there's no "change password" UI yet, so for now that just means
-- generating a new bcrypt hash and updating this row directly.
INSERT INTO admins (username, password_hash)
VALUES ('admin', '$2b$10$d09SLWwWUhkKENpiaMvxReEhjPyGOWK20ZdxZQ2akRjDrN7Qbh3xO')
ON CONFLICT (username) DO NOTHING;
