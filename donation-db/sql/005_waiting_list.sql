-- ============================================================
-- Migration: waiting list status (donor status dashboard support)
-- A submission lands here when it was checked against demand and
-- no NGO currently needs those items. It stays visible to the donor
-- as "pending" and can be promoted to 'matched' later if a new
-- ngo_demand shows up (future: a re-match job).
-- ============================================================

ALTER TYPE submission_status ADD VALUE IF NOT EXISTS 'waiting_list';
