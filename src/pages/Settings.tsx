import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import TimeInput from '../components/TimeInput'
import { useToast } from '../components/Toast'
import { toLocalDateString, formatDisplayDate } from '../lib/dateUtils'
import { activeTarget, formatTime12, DAY_TYPE_LABEL } from '../lib/sleepTargets'
import type { SleepTarget } from '../lib/sleepTargets'

// Wake target is shared across day types (same wake time every day, no social
// jetlag); wind-down differs between normal and content days.
export default function Settings() {
  const [effectiveFrom, setEffectiveFrom] = useState(toLocalDateString(new Date()))
  const [wake, setWake] = useState('')
  const [windNormal, setWindNormal] = useState('')
  const [windContent, setWindContent] = useState('')
  const [history, setHistory] = useState<SleepTarget[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const { fire } = useToast()

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    const { data } = await supabase
      .from('sleep_targets')
      .select('*')
      .eq('user_id', user.id)
      .order('effective_from', { ascending: false })
    const list = (data as SleepTarget[]) ?? []
    setHistory(list)

    // Pre-fill the form with the targets currently in effect (or sensible defaults).
    const today = toLocalDateString(new Date())
    const normal = activeTarget(list, today, 'normal_day')
    const content = activeTarget(list, today, 'content_day')
    setWake(normal?.wake_target ?? content?.wake_target ?? '13:00')
    setWindNormal(normal?.wind_down_target ?? '03:00')
    setWindContent(content?.wind_down_target ?? '20:30')
    setLoading(false)
  }

  async function handleSave(ev: React.FormEvent) {
    ev.preventDefault()
    if (!wake || !windNormal || !windContent) {
      setStatus({ type: 'error', msg: 'Please set all three times.' })
      return
    }
    setSaving(true); setStatus(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setStatus({ type: 'error', msg: 'Not logged in' }); setSaving(false); return }

    // Upsert one row per day type for the chosen effective_from. Saving with a
    // new date appends history; saving the same date overwrites that day's row.
    const rows = [
      { user_id: user.id, day_type: 'normal_day', wake_target: wake, wind_down_target: windNormal, effective_from: effectiveFrom },
      { user_id: user.id, day_type: 'content_day', wake_target: wake, wind_down_target: windContent, effective_from: effectiveFrom },
    ]
    const { error } = await supabase
      .from('sleep_targets')
      .upsert(rows, { onConflict: 'user_id,day_type,effective_from' })

    if (error) { setStatus({ type: 'error', msg: error.message }) }
    else {
      setStatus({ type: 'success', msg: 'Targets saved!' })
      fire('Targets saved! 🎯', 'Your sleep schedule is updated, Ankita.', '🎯')
      load()
    }
    setSaving(false)
  }

  if (loading) return <div className="page"><div className="empty"><div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} /></div></div>

  return (
    <div className="page">
      <div className="greeting">
        <div className="greeting-name">Settings ⚙️</div>
        <div className="greeting-sub">Set your sleep schedule targets for the reset.</div>
      </div>

      {status && <div className={`status-msg ${status.type}`}>{status.msg}</div>}

      <form onSubmit={handleSave}>
        <div className="card">
          <div className="card-title"><span className="card-title-icon">🎯</span> Sleep targets</div>

          <div className="field">
            <label className="label">Effective from</label>
            <div className="date-field">
              <span className="date-field-icon">📅</span>
              <input type="date" value={effectiveFrom} onChange={e => setEffectiveFrom(e.target.value)} />
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6 }}>
              New date = adds to history. Same date = updates that day's target.
            </div>
          </div>

          <div className="field">
            <TimeInput label="Wake-up time (every day)" value={wake} onChange={setWake} />
          </div>

          <div className="two-col" style={{ marginBottom: 0 }}>
            <TimeInput label="Wind-down · normal days" value={windNormal} onChange={setWindNormal} />
            <TimeInput label="Wind-down · content days" value={windContent} onChange={setWindContent} />
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
          {saving ? <><span className="spinner" /> Saving…</> : 'Save targets'}
        </button>
      </form>

      {history.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-title"><span className="card-title-icon">🕐</span> Target history</div>
          <div className="target-history">
            {history.map(t => (
              <div key={t.id} className="target-history-row">
                <span className="target-history-date">{formatDisplayDate(t.effective_from)}</span>
                <span className="target-history-type">{DAY_TYPE_LABEL[t.day_type]}</span>
                <span className="target-history-times">
                  wake {formatTime12(t.wake_target)} · wind-down {formatTime12(t.wind_down_target)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
