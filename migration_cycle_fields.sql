-- Trackly migration: new cycle fields on morning_logs
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query → Run).
-- Safe to run once; IF NOT EXISTS makes it idempotent.

alter table public.morning_logs
  add column if not exists menstruating boolean,
  add column if not exists cycle_flow   text,
  add column if not exists cycle_pain   text;

-- cycle_day and cycle_symptoms already exist from the original schema.
-- Medication (med_1_taken, med_2_taken) stays on morning_logs — the unified
-- Log page simply displays it under the Evening section, so no migration needed.
