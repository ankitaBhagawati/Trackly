import { useState } from 'react'
import type { MorningLog, EveningLog } from '../types'
import { downloadCSV } from '../lib/export'
import RangeToggle from '../components/RangeToggle'
import { useLogs, RANGE_LABEL } from '../lib/range'
import type { Range } from '../lib/range'
import { formatDisplayDate } from '../lib/dateUtils'

interface DailyRow { log_date: string; m?: MorningLog; e?: EveningLog }

function mergeDaily(morning: MorningLog[], evening: EveningLog[]): DailyRow[] {
  const map = new Map<string, DailyRow>()
  for (const m of morning) map.set(m.log_date, { log_date: m.log_date, m })
  for (const e of evening) {
    const row = map.get(e.log_date) ?? { log_date: e.log_date }
    row.e = e
    map.set(e.log_date, row)
  }
  return [...map.values()].sort((a, b) => (a.log_date < b.log_date ? 1 : -1))
}

export default function ViewData() {
  const [range, setRange] = useState<Range>('1w')
  const { morning, evening, loading } = useLogs(range)

  const rows = mergeDaily(morning, evening)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Your Data</div>
          <div className="page-sub">{RANGE_LABEL[range]} · {rows.length} {rows.length === 1 ? 'entry' : 'entries'}</div>
        </div>
        <button className="btn btn-secondary btn-sm" disabled={!rows.length} onClick={() => downloadCSV(morning, evening, range)}>⬇ Export</button>
      </div>

      <RangeToggle value={range} onChange={setRange} />

      {loading ? (
        <div className="empty"><div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} /></div>
      ) : !rows.length ? (
        <div className="empty"><div className="empty-icon">🗓️</div>No entries in this range</div>
      ) : (
        rows.map(r => <EntryCard key={r.log_date} row={r} />)
      )}
    </div>
  )
}

function fmtTime(t?: string | null): string | undefined {
  if (!t) return undefined
  const [h, m] = t.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return undefined
  const ap = h >= 12 ? 'PM' : 'AM'
  let h12 = h % 12
  if (h12 === 0) h12 = 12
  return `${h12}:${String(m).padStart(2, '0')} ${ap}`
}

function calcDuration(bed: string, wake: string): string {
  const [bh, bm] = bed.split(':').map(Number)
  const [wh, wm] = wake.split(':').map(Number)
  let mins = (wh * 60 + wm) - (bh * 60 + bm)
  if (mins < 0) mins += 24 * 60
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}

function EntryCard({ row }: { row: DailyRow }) {
  const { m, e } = row
  return (
    <div className="entry-card">
      <div className="entry-date">{formatDisplayDate(row.log_date)}</div>
      <div className="metric-grid">
        <Metric label="Bedtime" raw={fmtTime(m?.bedtime)} />
        <Metric label="Wake time" raw={fmtTime(m?.wake_time)} />
        <Metric label="Sleep duration" raw={m?.bedtime && m?.wake_time ? calcDuration(m.bedtime, m.wake_time) : undefined} />
        <Metric label="Sleep quality" value={m?.sleep_quality} scale />
        <Metric label="Energy" value={m?.energy} scale />
        <Metric label="Mood" value={m?.mood} scale />
        <Metric label="Stress" value={m?.stress} scale invert />
        {m?.menstruating && <Metric label="Cycle" raw={`Day ${m.cycle_day ?? '?'}${m.cycle_flow ? ` · ${m.cycle_flow}` : ''}`} />}
        <Metric label="Meds" bool={m ? m.med_1_taken && m.med_2_taken : undefined} />
        <Metric label="Workout" bool={e?.workout_done} />
        {e?.workout_done && <Metric label="Workout type" raw={e.workout_type ?? '—'} />}
        {e?.workout_done && <Metric label="Workout duration" raw={e.workout_duration ? `${e.workout_duration} min` : undefined} />}
        {e?.workout_done && <Metric label="Intensity" value={e.workout_intensity ?? undefined} scale />}
        <Metric label="Napped" bool={e?.napped} />
        {e?.napped && <Metric label="Nap time" raw={fmtTime(e.nap_time)} />}
        {e?.napped && <Metric label="Nap duration" raw={e.nap_duration ? `${e.nap_duration} min` : undefined} />}
        <Metric label="Protein" bool={e?.protein_enough} />
        <Metric label="Water" bool={e?.water_enough} />
        <Metric label="Work" raw={e ? `${e.work_hours}h` : undefined} />
        <Metric label="Productivity" value={e?.productivity_scale} scale />
        <Metric label="Deep work" bool={e?.deep_work_done} />
        <Metric label="Screen" raw={e ? `${e.screen_time_hours}h` : undefined} />
        <Metric label="End mood" value={e?.end_mood} scale />
      </div>
      {(e?.caffeine_log?.length || e?.today_win || e?.tomorrow_focus || m?.top_priority) && (
        <div className="entry-text">
          {!!e?.caffeine_log?.length && (
            <div><b>Caffeine:</b> {e.caffeine_log.map(c => `${c.cups} cup${c.cups === 1 ? '' : 's'}${c.time ? ` @ ${fmtTime(c.time)}` : ''}`).join(', ')}</div>
          )}
          {m?.top_priority && <div><b>Priority:</b> {m.top_priority}</div>}
          {e?.today_win && <div><b>Win:</b> {e.today_win}</div>}
          {e?.tomorrow_focus && <div><b>Tomorrow:</b> {e.tomorrow_focus}</div>}
        </div>
      )}
    </div>
  )
}

function Metric({ label, value, raw, bool, scale = false, invert = false }: {
  label: string; value?: number; raw?: string; bool?: boolean; scale?: boolean; invert?: boolean
}) {
  let display: React.ReactNode = '—'
  let color = 'var(--text)'
  if (raw != null) display = raw
  else if (bool !== undefined) {
    display = bool ? '✓ Yes' : '✗ No'
    color = bool ? 'var(--accent)' : 'var(--text-3)'
  } else if (value != null) {
    display = `${value}/10`
    if (scale) {
      const good = invert ? value <= 4 : value >= 7
      const bad = invert ? value >= 7 : value <= 4
      color = good ? 'var(--accent)' : bad ? 'var(--red)' : 'var(--yellow)'
    }
  } else {
    color = 'var(--text-3)'
  }
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <span className="metric-value" style={{ color }}>{display}</span>
    </div>
  )
}
