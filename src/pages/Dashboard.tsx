import { useState, useEffect } from 'react'
import type { MorningLog, EveningLog } from '../types'
import { LineChart, BarChart } from '../components/Charts'
import type { Point } from '../components/Charts'
import RangeToggle from '../components/RangeToggle'
import { useLogs, dateList, shortLabel } from '../lib/range'
import type { Range } from '../lib/range'
import { supabase } from '../lib/supabase'
import { toLocalDateString } from '../lib/dateUtils'
import {
  useSleepTargets, dayTypeForDate, activeTarget, computeStreak,
  timeToHours, formatTime12, formatHourCompact, DAY_TYPE_LABEL,
} from '../lib/sleepTargets'

export default function Dashboard() {
  const [range, setRange] = useState<Range>('1w')
  const { morning, evening, loading } = useLogs(range)

  const dates = dateList(range)
  const mByDate = new Map(morning.map(m => [m.log_date, m]))
  const eByDate = new Map(evening.map(e => [e.log_date, e]))

  const series = (pick: (m?: MorningLog, e?: EveningLog) => number | null | undefined): Point[] =>
    dates.map(d => {
      const v = pick(mByDate.get(d), eByDate.get(d))
      return { label: shortLabel(d, range), value: v == null ? null : v }
    })

  const sleep = series(m => m?.sleep_quality)
  const mood = series(m => m?.mood)
  const energy = series(m => m?.energy)
  const stress = series(m => m?.stress)
  const screen = series((_m, e) => e?.screen_time_hours)
  const productivity = series((_m, e) => e?.productivity_scale)
  const work = series((_m, e) => e?.work_hours)

  const avg = (pts: Point[]) => {
    const vals = pts.map(p => p.value).filter((v): v is number => v != null)
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
  }
  const fmt = (n: number | null, d = 1) => n == null ? '—' : n.toFixed(d)

  if (loading) return <div className="page"><div className="empty"><div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} /></div></div>

  const entryCount = new Set([...mByDate.keys(), ...eByDate.keys()]).size

  return (
    <div className="page">
      <div className="greeting">
        <div className="greeting-name">Dashboard 📈</div>
        <div className="greeting-sub">Your trends at a glance, Ankita.</div>
      </div>

      <SleepResetCard />

      <RangeToggle value={range} onChange={setRange} />

      {entryCount === 0 ? (
        <div className="empty"><div className="empty-icon">🌱</div>No data in this range yet — log a day to see your trends.</div>
      ) : (
        <>
          <div className="stat-grid">
            <Stat label="Avg sleep" value={fmt(avg(sleep))} suffix="/10" accent="var(--primary)" />
            <Stat label="Avg mood" value={fmt(avg(mood))} suffix="/10" accent="var(--accent)" />
            <Stat label="Avg energy" value={fmt(avg(energy))} suffix="/10" accent="var(--secondary)" />
            <Stat label="Avg screen" value={fmt(avg(screen))} suffix="h" accent="var(--clay)" />
          </div>

          <div className="chart-grid">
            <ChartCard title="😴 Sleep quality"><LineChart data={sleep} color="var(--primary)" min={0} max={10} /></ChartCard>
            <ChartCard title="🙂 Mood"><LineChart data={mood} color="var(--accent)" min={0} max={10} /></ChartCard>
            <ChartCard title="⚡ Energy"><LineChart data={energy} color="var(--secondary)" min={0} max={10} /></ChartCard>
            <ChartCard title="🧘 Stress"><LineChart data={stress} color="var(--clay)" min={0} max={10} /></ChartCard>
            <ChartCard title="📱 Screen time"><BarChart data={screen} color="var(--clay)" unit="hours" /></ChartCard>
            <ChartCard title="🚀 Productivity"><LineChart data={productivity} color="var(--primary)" min={0} max={10} /></ChartCard>
            <ChartCard title="💼 Work hours"><BarChart data={work} color="var(--secondary)" unit="hours" /></ChartCard>
          </div>
        </>
      )}
    </div>
  )
}

function Stat({ label, value, suffix, accent }: { label: string; value: string; suffix: string; accent: string }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color: accent }}>{value}<span className="stat-suffix">{suffix}</span></div>
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="card-title">{title}</div>
      {children}
    </div>
  )
}

// Minimal shape we read for the sleep-reset card (streak + this week's chart).
type WakeRow = { log_date: string; wake_time: string | null; wake_variance_minutes: number | null }

/**
 * Sleep-reset summary: today's day type, active wake / wind-down targets, the
 * current on-target streak, and this week's wake times plotted against the
 * (flat) wake-target line. Fetches its own last-60-days of wake data so it's
 * independent of the dashboard's range toggle and always reflects "this week".
 */
function SleepResetCard() {
  const { targets, loading: targetsLoading } = useSleepTargets()
  const [rows, setRows] = useState<WakeRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { if (active) setLoading(false); return }
      // 60 days is plenty of history for a streak that resets every few days.
      const cutoff = new Date()
      cutoff.setDate(cutoff.getDate() - 60)
      const { data } = await supabase
        .from('morning_logs')
        .select('log_date, wake_time, wake_variance_minutes')
        .eq('user_id', user.id)
        .gte('log_date', toLocalDateString(cutoff))
        .order('log_date', { ascending: true })
      if (!active) return
      setRows((data as WakeRow[]) ?? [])
      setLoading(false)
    })()
    return () => { active = false }
  }, [])

  if (loading || targetsLoading) {
    return <div className="card"><div className="empty" style={{ padding: '20px 0' }}><div className="spinner" style={{ width: 22, height: 22, borderWidth: 3 }} /></div></div>
  }

  const today = toLocalDateString(new Date())
  const todayType = dayTypeForDate(today)
  const todayTarget = activeTarget(targets, today, todayType)

  if (targets.length === 0) {
    return (
      <div className="card">
        <div className="card-title"><span className="card-title-icon">🌙</span> Sleep reset</div>
        <div className="empty" style={{ padding: '16px 0' }}>
          No targets set yet — run the seed block in <code>migration_sleep_targets.sql</code> to start tracking your reset.
        </div>
      </div>
    )
  }

  // Streak: consecutive on-target days ending today (or yesterday if unlogged).
  const varianceByDate = new Map(rows.map(r => [r.log_date, r.wake_variance_minutes]))
  const streak = computeStreak(varianceByDate, today)

  // This week's wake times as decimal hours, plotted against the flat target.
  const week = dateList('1w')
  const wakeByDate = new Map(rows.map(r => [r.log_date, r.wake_time]))
  const wakePts: Point[] = week.map(d => {
    const wt = wakeByDate.get(d)
    return { label: shortLabel(d, '1w'), value: wt ? timeToHours(wt) : null }
  })

  // Y window: fit the week's wake times and the target line with a little padding.
  const refVal = todayTarget ? timeToHours(todayTarget.wake_target) : null
  const pool = wakePts.map(p => p.value).filter((v): v is number => v != null)
  if (refVal != null) pool.push(refVal)
  let lo = 10, hi = 16
  if (pool.length) { lo = Math.floor(Math.min(...pool) - 1); hi = Math.ceil(Math.max(...pool) + 1) }
  if (hi - lo < 3) hi = lo + 3

  return (
    <div className="card">
      <div className="card-title"><span className="card-title-icon">🌙</span> Sleep reset</div>
      <div className="stat-grid">
        <Stat label="Today" value={DAY_TYPE_LABEL[todayType]} suffix="" accent="var(--secondary)" />
        <Stat label="Wake target" value={todayTarget ? formatTime12(todayTarget.wake_target) : '—'} suffix="" accent="var(--primary)" />
        <Stat label="Wind-down" value={todayTarget ? formatTime12(todayTarget.wind_down_target) : '—'} suffix="" accent="var(--accent)" />
        <Stat label="Streak" value={String(streak)} suffix="d" accent="var(--clay)" />
      </div>
      <div style={{ marginTop: 16 }}>
        <div className="card-title" style={{ fontSize: 13 }}>📈 Wake time vs target · this week</div>
        <div style={{ maxWidth: 440, margin: '0 auto' }}>
          <LineChart
            data={wakePts}
            color="var(--primary)"
            min={lo}
            max={hi}
            yFormat={formatHourCompact}
            refLine={refVal != null ? { value: refVal, label: 'target', color: 'var(--accent)' } : undefined}
          />
        </div>
      </div>
    </div>
  )
}
