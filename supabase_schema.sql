-- Run this in your Supabase SQL editor

create table if not exists morning_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  log_date date not null,
  bedtime time,
  wake_time time,
  sleep_quality int check (sleep_quality between 1 and 10),
  energy int check (energy between 1 and 10),
  mood int check (mood between 1 and 10),
  stress int check (stress between 1 and 10),
  cycle_day int,
  cycle_symptoms text[] default '{}',
  med_1_taken boolean default false,
  med_2_taken boolean default false,
  plan_workout boolean default false,
  top_priority text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, log_date)
);

create table if not exists evening_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  log_date date not null,
  workout_done boolean default false,
  workout_type text,
  workout_duration int,
  workout_intensity int check (workout_intensity between 1 and 10),
  protein_enough boolean default false,
  ate_junk boolean default false,
  water_enough boolean default false,
  napped boolean default false,
  nap_time time,
  nap_duration int,
  work_hours numeric(4,1) default 0,
  productivity_scale int check (productivity_scale between 1 and 10),
  deep_work_done boolean default false,
  screen_time_hours numeric(4,1) default 0,
  caffeine_log jsonb default '[]',
  today_win text default '',
  tomorrow_focus text default '',
  end_mood int check (end_mood between 1 and 10),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, log_date)
);

create table if not exists spot_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  log_timestamp timestamptz not null default now(),
  type text check (type in ('symptom', 'medication', 'cycle_change')),
  description text not null,
  details jsonb default '{}',
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table morning_logs enable row level security;
alter table evening_logs enable row level security;
alter table spot_logs enable row level security;

-- RLS policies: users only see their own rows
create policy "own morning_logs" on morning_logs for all using (auth.uid() = user_id);
create policy "own evening_logs" on evening_logs for all using (auth.uid() = user_id);
create policy "own spot_logs" on spot_logs for all using (auth.uid() = user_id);
