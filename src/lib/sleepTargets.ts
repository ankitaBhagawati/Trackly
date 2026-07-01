import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import { prevDay } from './dateUtils'

// ─── Day types ──────────────────────────────────────────────────────────────
// The phase-reset splits the week into two kinds of day. Wake target is the
// SAME every day (to avoid social jetlag); only the wind-down differs by type.
export type DayType = 'normal_day' | 'content_day'

// Content days are Wednesday and Friday (video shoot/edit). Date.getDay():
// Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6.
export const CONTENT_WEEKDAYS = [3, 5]

export const DAY_TYPE_LABEL: Record<DayType, string> = {
  normal_day: 'Normal',
  content_day: 'Content Day',
}

/** Derive the day type from a YYYY-MM-DD date's weekday. */
export function dayTypeForDate(dateStr: string): DayType {
  const [y, m, d] = dateStr.split('-').map(Number)
  const weekday = new Date(y, m - 1, d).getDay()
  return CONTENT_WEEKDAYS.includes(weekday) ? 'content_day' : 'normal_day'
}

// ─── Target model ───────────────────────────────────────────────────────────
export interface SleepTarget {
  id?: string
  user_id?: string
  day_type: DayType
  wake_target: string      // "HH:MM" (24h)
  wind_down_target: string // "HH:MM" (24h)
  effective_from: string   // "YYYY-MM-DD"
  created_at?: string
}

/**
 * The target in effect for a date + day type: the row with the latest
 * effective_from that is on or before the date. Returns null if none apply yet
 * (e.g. before any target was configured).
 */
export function activeTarget(targets: SleepTarget[], dateStr: string, dayType: DayType): SleepTarget | null {
  const applicable = targets
    .filter(t => t.day_type === dayType && t.effective_from <= dateStr)
    .sort((a, b) => (a.effective_from < b.effective_from ? 1 : -1)) // latest first
  return applicable[0] ?? null
}

// ─── Time helpers ───────────────────────────────────────────────────────────
/** "HH:MM" → minutes from midnight. */
export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** "HH:MM" → decimal hours (for charting), e.g. "13:30" → 13.5. */
export function timeToHours(t: string): number {
  return timeToMinutes(t) / 60
}

/** "HH:MM" (24h) → "1:00 PM". */
export function formatTime12(t: string): string {
  const [h, m] = t.split(':').map(Number)
  const ap = h >= 12 ? 'PM' : 'AM'
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${hh}:${String(m).padStart(2, '0')} ${ap}`
}

/** Decimal hours → compact axis tick, e.g. 13 → "1p", 11 → "11a". */
export function formatHourCompact(hours: number): string {
  const h = Math.floor(((hours % 24) + 24) % 24)
  const ap = h >= 12 ? 'p' : 'a'
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${hh}${ap}`
}

/** Signed variance in minutes, e.g. +12 → "+12m", -5 → "-5m", 0 → "on target". */
export function formatVariance(mins: number): string {
  if (mins === 0) return 'on target'
  return `${mins > 0 ? '+' : '−'}${Math.abs(mins)}m`
}

/**
 * Signed variance (actual − target) in minutes, wrapped to the shortest
 * distance around the 24h clock so a wake time is measured by how far off the
 * target it is regardless of which side of midnight it lands on. Negative =
 * woke earlier than target, positive = woke later.
 */
export function wakeVarianceMinutes(wakeTime: string, wakeTarget: string): number {
  let diff = timeToMinutes(wakeTime) - timeToMinutes(wakeTarget)
  if (diff > 720) diff -= 1440
  if (diff < -720) diff += 1440
  return diff
}

// ─── Streak ─────────────────────────────────────────────────────────────────
// A day "counts" when its wake variance is within ±STREAK_TOLERANCE_MIN.
export const STREAK_TOLERANCE_MIN = 15

/**
 * Consecutive counting days ending at today (or yesterday if today isn't logged
 * yet, so an un-logged current day doesn't zero out a real streak). A missing
 * day or an out-of-tolerance day ends the streak.
 */
export function computeStreak(
  varianceByDate: Map<string, number | null | undefined>,
  today: string,
  tolerance = STREAK_TOLERANCE_MIN,
): number {
  let cursor = today
  const todayVar = varianceByDate.get(today)
  if (todayVar == null) cursor = prevDay(today) // today not logged → start from yesterday

  let streak = 0
  while (true) {
    const v = varianceByDate.get(cursor)
    if (v == null || Math.abs(v) > tolerance) break
    streak++
    cursor = prevDay(cursor)
  }
  return streak
}

// ─── Fetch hook ─────────────────────────────────────────────────────────────
/** Loads all of the current user's sleep targets, newest effective_from first. */
export function useSleepTargets() {
  const [targets, setTargets] = useState<SleepTarget[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { if (active) setLoading(false); return }
      const { data } = await supabase
        .from('sleep_targets')
        .select('*')
        .eq('user_id', user.id)
        .order('effective_from', { ascending: false })
      if (!active) return
      setTargets((data as SleepTarget[]) ?? [])
      setLoading(false)
    })()
    return () => { active = false }
  }, [])

  return { targets, loading }
}
