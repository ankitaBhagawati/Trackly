import { useState } from 'react'
import type { MorningLog, EveningLog } from '../types'
import { LineChart, BarChart } from '../components/Charts'
import type { Point } from '../components/Charts'
import RangeToggle from '../components/RangeToggle'
import { useLogs, dateList, shortLabel } from '../lib/range'
import type { Range } from '../lib/range'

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
