export interface MorningLog {
  id?: string
  user_id?: string
  log_date: string
  bedtime: string
  wake_time: string
  sleep_quality: number
  energy: number
  mood: number
  stress: number
  menstruating: boolean | null
  cycle_day: number | null
  cycle_flow: string | null
  cycle_pain: string | null
  cycle_symptoms: string[]
  med_1_taken: boolean
  med_2_taken: boolean
  plan_workout: boolean
  top_priority: string
  // Signed minutes of wake_time vs the active wake_target (see lib/sleepTargets).
  // Null until the day is saved, or when no target/wake time is available.
  wake_variance_minutes?: number | null
  created_at?: string
  updated_at?: string
}

export interface CaffeineEntry {
  cups: number
  time: string
}

export interface EveningLog {
  id?: string
  user_id?: string
  log_date: string
  workout_done: boolean
  workout_type: string | null
  workout_duration: number | null
  workout_intensity: number | null
  protein_enough: boolean
  ate_junk: boolean
  water_enough: boolean
  napped: boolean
  nap_time: string | null
  nap_duration: number | null
  work_hours: number
  productivity_scale: number
  deep_work_done: boolean
  screen_time_hours: number
  caffeine_log: CaffeineEntry[]
  today_win: string
  tomorrow_focus: string
  end_mood: number
  created_at?: string
  updated_at?: string
}

export interface SpotLog {
  id?: string
  user_id?: string
  log_timestamp: string
  type: 'symptom' | 'medication' | 'cycle_change'
  description: string
  details: Record<string, unknown>
  created_at?: string
}
