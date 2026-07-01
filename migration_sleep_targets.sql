-- Trackly migration: sleep schedule targets + wake variance
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query → Run).
-- Additive and idempotent: creates a new table and one new column, so it will
-- not touch existing morning_logs / evening_logs data.

-- ── 1. sleep_targets ────────────────────────────────────────────────────────
-- Configurable wake / wind-down goals per day type. We never overwrite a target
-- when it shifts during the phase-reset — instead we insert a new row with a
-- later `effective_from`, so the full history of targets is preserved. The
-- "active" target for any date is the row with the latest effective_from that
-- is on or before that date (see src/lib/sleepTargets.ts → activeTarget).
create table if not exists public.sleep_targets (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references auth.users not null,
  -- normal_day = Mon/Tue/Thu/Sat/Sun · content_day = Wed/Fri (video shoot/edit)
  day_type         text not null check (day_type in ('normal_day', 'content_day')),
  wake_target      time not null,          -- same every day of the week (no social jetlag)
  wind_down_target time not null,          -- differs by day type
  effective_from   date not null,          -- first date this target applies from
  created_at       timestamptz default now(),
  -- one target per (day_type, date) so re-running a given day upserts cleanly
  unique (user_id, day_type, effective_from)
);

alter table public.sleep_targets enable row level security;

create policy "own sleep_targets" on public.sleep_targets
  for all using (auth.uid() = user_id);

-- ── 2. morning_logs.wake_variance_minutes ───────────────────────────────────
-- Signed difference (actual wake_time − active wake_target) in minutes.
-- Negative = woke earlier than target, positive = woke later. Computed and
-- stored on save; existing rows stay null until they are re-saved.
alter table public.morning_logs
  add column if not exists wake_variance_minutes int;

-- ── 3. Seed the current targets (OPTIONAL) ──────────────────────────────────
-- Edit the email below to your login email, then run this block once to load
-- today's targets. As the reset progresses, re-run with a new effective_from
-- (or just current_date on a later day) and updated times to append history.
--
-- insert into public.sleep_targets (user_id, day_type, wake_target, wind_down_target, effective_from)
-- select u.id, v.day_type, v.wake_target::time, v.wind_down_target::time, current_date
-- from auth.users u,
--   (values
--     ('normal_day',  '13:00', '03:00'),   -- wake 1:00 PM, wind-down 3:00 AM
--     ('content_day', '13:00', '20:30')    -- wake 1:00 PM, wind-down 8:30 PM (after content wrap)
--   ) as v(day_type, wake_target, wind_down_target)
-- where u.email = 'YOUR_EMAIL_HERE'
-- on conflict (user_id, day_type, effective_from)
-- do update set wake_target      = excluded.wake_target,
--               wind_down_target = excluded.wind_down_target;
