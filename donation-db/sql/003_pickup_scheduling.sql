-- ============================================================
-- Migration: pickup scheduling (Module 3, Weeks 5-6)
-- Adds the fields needed to store a donor's chosen pickup slot.
-- ============================================================

ALTER TABLE donation_submissions
  ADD COLUMN IF NOT EXISTS pickup_date DATE,
  ADD COLUMN IF NOT EXISTS pickup_time_slot TEXT;
