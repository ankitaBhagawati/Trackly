import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import type { MorningLog, EveningLog } from '../types'
import { toLocalDateString } from './dateUtils'

export type Range = '1d' | '1w' | '1m'
export const RANGE_DAYS: Record<Range, number> = { '1d': 1, '1w': 7, '1m': 30 }
export const RANGE_LABEL: Record<Range, string> = { '1d': '1 Day', '1w': '1 Week', '1m': '1 Month' }

/** Ascending list of YYYY-MM-DD covering the range, ending today. */
export function dateList(range: Range): string[] {
  const days = RANGE_DAYS[range]
  const out: string[] = []
  const today = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    out.push(toLocalDateString(d))
  }
  return out
}

/** Short axis label, e.g. "Jun 24" (1m) or "Mon" (1w). */
export function shortLabel(dateStr: string, range: Range): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  if (range === '1w') return date.toLocaleDateString('en-US', { weekday: 'short' })
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function useLogs(range: Range) {
  const [morning, setMorning] = useState<MorningLog[]>([])
  const [evening, setEvening] = useState<EveningLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { if (active) setLoading(false); return }
      const cutoff = dateList(range)[0]
      const [m, e] = await Promise.all([
        supabase.from('morning_logs').select('*').eq('user_id', user.id).gte('log_date', cutoff).order('log_date', { ascending: true }),
        supabase.from('evening_logs').select('*').eq('user_id', user.id).gte('log_date', cutoff).order('log_date', { ascending: true }),
      ])
      if (!active) return
      setMorning(m.data ?? []); setEvening(e.data ?? [])
      setLoading(false)
    })()
    return () => { active = false }
  }, [range])

  return { morning, evening, loading }
}
