import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { MorningLog, EveningLog, CaffeineEntry } from '../types'
import DateNav from '../components/DateNav'
import Slider from '../components/Slider'
import YesNo from '../components/YesNo'
import TimeInput from '../components/TimeInput'
import { toLocalDateString } from '../lib/dateUtils'
import { useToast } from '../components/Toast'
import {
  useSleepTargets, dayTypeForDate, activeTarget, wakeVarianceMinutes,
  formatTime12, formatVariance,
} from '../lib/sleepTargets'

const SYMPTOMS = ['cramps', 'headache', 'PMS', 'fatigue', 'mood swing', 'bloating', 'back pain']
const FLOW_OPTIONS = ['spotting', 'light', 'medium', 'heavy']
const PAIN_OPTIONS = ['none', 'mild', 'moderate', 'severe']
const WORKOUT_TYPES = ['cardio', 'strength', 'yoga', 'walking', 'cycling', 'HIIT', 'pilates', 'stretching', 'other']

type MorningForm = Omit<MorningLog, 'id' | 'user_id' | 'created_at' | 'updated_at'>
type EveningForm = Omit<EveningLog, 'id' | 'user_id' | 'created_at' | 'updated_at'>

const defaultMorning = (date: string): MorningForm => ({
  log_date: date, bedtime: '', wake_time: '', sleep_quality: 7,
  energy: 7, mood: 7, stress: 5,
  menstruating: null, cycle_day: null, cycle_flow: null, cycle_pain: null, cycle_symptoms: [],
  med_1_taken: false, med_2_taken: false,
  plan_workout: false, top_priority: '',
})

const defaultEvening = (date: string): EveningForm => ({
  log_date: date, workout_done: false, workout_type: null,
  workout_duration: null, workout_intensity: null,
  protein_enough: false, ate_junk: false, water_enough: false,
  napped: false, nap_time: null, nap_duration: null,
  work_hours: 0, productivity_scale: 7, deep_work_done: false,
  screen_time_hours: 0, caffeine_log: [],
  today_win: '', tomorrow_focus: '', end_mood: 7,
})

type Combined = { m: MorningForm; e: EveningForm }

const TOASTS: { check: (c: Combined) => boolean; title: string; msg: string; icon: string }[] = [
  { check: c => c.m.energy >= 8, title: 'High energy! ⚡', msg: "You're starting strong today, Ankita!", icon: '⚡' },
  { check: c => c.m.sleep_quality >= 8, title: 'Amazing sleep! 🌟', msg: 'That rest will power your whole day.', icon: '🌟' },
  { check: c => c.e.workout_done, title: 'Crushed it! 💪', msg: 'You showed up and got it done. Huge!', icon: '💪' },
  { check: c => c.e.protein_enough && c.e.water_enough, title: 'Nutrition win! 🥗', msg: 'Protein + hydration = recovery mode on.', icon: '🥗' },
  { check: c => c.e.deep_work_done, title: 'Deep work done! 🧠', msg: "Serious progress today. You're building something great.", icon: '🧠' },
  { check: c => c.e.productivity_scale >= 8, title: 'Peak productivity! 🚀', msg: 'You were in the zone, Ankita!', icon: '🚀' },
  { check: c => c.m.stress <= 3, title: 'Super calm! 🧘', msg: "Low stress — you're in the zone.", icon: '🧘' },
  { check: c => c.m.med_1_taken && c.m.med_2_taken, title: 'Meds on track! ✅', msg: 'Consistency is everything. Good job!', icon: '✅' },
  { check: c => c.e.end_mood >= 8, title: 'Great vibes! ✨', msg: 'Ending the day on a high — love that.', icon: '✨' },
]

export default function DailyLog() {
  const [date, setDate] = useState(toLocalDateString(new Date()))
  const [m, setM] = useState<MorningForm>(defaultMorning(date))
  const [e, setE] = useState<EveningForm>(defaultEvening(date))
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [morningId, setMorningId] = useState<string | null>(null)
  const [eveningId, setEveningId] = useState<string | null>(null)
  const { fire } = useToast()
  const { targets } = useSleepTargets()

  // The wake target that applies to the day being logged (null if none set yet).
  const wakeTgt = activeTarget(targets, date, dayTypeForDate(date))
  const liveVariance = wakeTgt && m.wake_time ? wakeVarianceMinutes(m.wake_time, wakeTgt.wake_target) : null

  useEffect(() => { loadExisting(date) }, [date])

  async function loadExisting(d: string) {
    setFetching(true); setMorningId(null); setEveningId(null); setStatus(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setFetching(false); return }
    const [mr, er] = await Promise.all([
      supabase.from('morning_logs').select('*').eq('user_id', user.id).eq('log_date', d).maybeSingle(),
      supabase.from('evening_logs').select('*').eq('user_id', user.id).eq('log_date', d).maybeSingle(),
    ])
    if (mr.data) { setMorningId(mr.data.id); setM({ ...defaultMorning(d), ...mr.data, cycle_symptoms: mr.data.cycle_symptoms ?? [] }) }
    else setM(defaultMorning(d))
    if (er.data) { setEveningId(er.data.id); setE({ ...defaultEvening(d), ...er.data, caffeine_log: er.data.caffeine_log ?? [] }) }
    else setE(defaultEvening(d))
    setFetching(false)
  }

  function setMf<K extends keyof MorningForm>(k: K, v: MorningForm[K]) { setM(f => ({ ...f, [k]: v })) }
  function setEf<K extends keyof EveningForm>(k: K, v: EveningForm[K]) { setE(f => ({ ...f, [k]: v })) }

  function toggleSymptom(s: string) {
    setM(f => ({ ...f, cycle_symptoms: f.cycle_symptoms.includes(s) ? f.cycle_symptoms.filter(x => x !== s) : [...f.cycle_symptoms, s] }))
  }

  function addCaffeine() { setEf('caffeine_log', [...e.caffeine_log, { cups: 1, time: '' }]) }
  function removeCaffeine(i: number) { setEf('caffeine_log', e.caffeine_log.filter((_, idx) => idx !== i)) }
  function updateCaffeine(i: number, patch: Partial<CaffeineEntry>) {
    setEf('caffeine_log', e.caffeine_log.map((c, idx) => idx === i ? { ...c, ...patch } : c))
  }

  function fireAchievements(c: Combined) {
    const fired: string[] = []
    for (const t of TOASTS) {
      if (t.check(c)) {
        setTimeout(() => fire(t.title, t.msg, t.icon), fired.length * 650)
        fired.push(t.title)
        if (fired.length >= 3) break
      }
    }
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault(); setLoading(true); setStatus(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setStatus({ type: 'error', msg: 'Not logged in' }); setLoading(false); return }

    // If not menstruating, clear cycle detail fields
    const mClean: MorningForm = m.menstruating === false
      ? { ...m, cycle_day: null, cycle_flow: null, cycle_pain: null, cycle_symptoms: [] }
      : m

    // Compare the submitted wake time to the active wake_target for this day's
    // type and store the signed variance (null if no target or no wake time).
    const dayTarget = activeTarget(targets, mClean.log_date, dayTypeForDate(mClean.log_date))
    const wakeVariance = dayTarget && mClean.wake_time
      ? wakeVarianceMinutes(mClean.wake_time, dayTarget.wake_target)
      : null

    const now = new Date().toISOString()
    const mPayload = { ...mClean, user_id: user.id, updated_at: now, wake_variance_minutes: wakeVariance }
    const ePayload = { ...e, user_id: user.id, updated_at: now }

    const ops = []
    ops.push(morningId
      ? supabase.from('morning_logs').update(mPayload).eq('id', morningId)
      : supabase.from('morning_logs').insert(mPayload))
    ops.push(eveningId
      ? supabase.from('evening_logs').update(ePayload).eq('id', eveningId)
      : supabase.from('evening_logs').insert(ePayload))

    const results = await Promise.all(ops)
    const err = results.find(r => r.error)?.error
    if (err) { setStatus({ type: 'error', msg: err.message }) }
    else {
      setStatus({ type: 'success', msg: 'Day saved!' })
      fireAchievements({ m: mClean, e })
      loadExisting(date)
    }
    setLoading(false)
  }

  const isToday = date === toLocalDateString(new Date())

  if (fetching) return <div className="page"><div className="empty"><div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} /></div></div>

  return (
    <div className="page">
      {isToday && (
        <div className="greeting">
          <div className="greeting-name">Hello, Ankita ☀️</div>
          <div className="greeting-sub">Log your day — fill in whatever you like, then save.</div>
        </div>
      )}
      <DateNav date={date} onChange={setDate} />
      {status && <div className={`status-msg ${status.type}`}>{status.msg}</div>}

      <form onSubmit={handleSubmit}>
        {/* ─── MORNING ─── */}
        <div className="section-divider"><span className="section-divider-text">☀️ Morning</span></div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">🌙</span> Sleep</div>
          <div className="two-col">
            <TimeInput label="Bedtime" value={m.bedtime} onChange={v => setMf('bedtime', v)} />
            <TimeInput label="Wake time" value={m.wake_time} onChange={v => setMf('wake_time', v)} />
          </div>
          {m.bedtime && m.wake_time && (
            <div className="duration-badge" style={{ marginTop: 12 }}>⏱ {calcDuration(m.bedtime, m.wake_time)} sleep</div>
          )}
          {wakeTgt && m.wake_time && (
            <div className="duration-badge" style={{ marginTop: 8 }}>
              🎯 Target {formatTime12(wakeTgt.wake_target)} · {formatVariance(liveVariance!)}
            </div>
          )}
          <Slider label="Sleep quality" value={m.sleep_quality} onChange={v => setMf('sleep_quality', v)} lowLabel="Terrible" highLabel="Amazing" />
        </div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">📊</span> Baseline</div>
          <Slider label="Energy" value={m.energy} onChange={v => setMf('energy', v)} lowLabel="Drained" highLabel="Energized" />
          <Slider label="Mood" value={m.mood} onChange={v => setMf('mood', v)} lowLabel="Low" highLabel="Great" />
          <Slider label="Stress" value={m.stress} onChange={v => setMf('stress', v)} lowLabel="Calm" highLabel="Stressed" />
        </div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">🌸</span> Cycle</div>
          <YesNo label="Menstruating today?" value={m.menstruating} onChange={v => setMf('menstruating', v)} />
          {m.menstruating === true && (
            <div className="gate-section">
              <div className="field">
                <label className="label">Cycle day</label>
                <input type="number" onFocus={ev => ev.target.select()} min={1} max={35} placeholder="e.g. 3" value={m.cycle_day ?? ''} onChange={e2 => setMf('cycle_day', e2.target.value ? Number(e2.target.value) : null)} />
              </div>
              <div className="field">
                <label className="label">Flow</label>
                <div className="checkbox-grid">
                  {FLOW_OPTIONS.map(f => (
                    <label key={f} className={`checkbox-chip${m.cycle_flow === f ? ' checked' : ''}`}>
                      <input type="radio" name="flow" checked={m.cycle_flow === f} onChange={() => setMf('cycle_flow', f)} />{f}
                    </label>
                  ))}
                </div>
              </div>
              <div className="field">
                <label className="label">Pain</label>
                <div className="checkbox-grid">
                  {PAIN_OPTIONS.map(p => (
                    <label key={p} className={`checkbox-chip${m.cycle_pain === p ? ' checked' : ''}`}>
                      <input type="radio" name="pain" checked={m.cycle_pain === p} onChange={() => setMf('cycle_pain', p)} />{p}
                    </label>
                  ))}
                </div>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label className="label">Other symptoms</label>
                <div className="checkbox-grid">
                  {SYMPTOMS.map(s => (
                    <label key={s} className={`checkbox-chip${m.cycle_symptoms.includes(s) ? ' checked' : ''}`}>
                      <input type="checkbox" checked={m.cycle_symptoms.includes(s)} onChange={() => toggleSymptom(s)} />{s}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">🎯</span> Today's Plan</div>
          <YesNo label="Planning to work out today?" value={m.plan_workout} onChange={v => setMf('plan_workout', v)} />
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label">Top priority</label>
            <input type="text" placeholder="What must get done today?" value={m.top_priority} onChange={e2 => setMf('top_priority', e2.target.value)} />
          </div>
        </div>

        {/* ─── EVENING ─── */}
        <div className="section-divider"><span className="section-divider-text">🌙 Evening</span></div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">🏃</span> Habits</div>
          <YesNo label="Workout done?" value={e.workout_done} onChange={v => setEf('workout_done', v)} />
          {e.workout_done && (
            <div className="gate-section">
              <div className="field">
                <label className="label">Workout type</label>
                <select value={e.workout_type ?? ''} onChange={e2 => setEf('workout_type', e2.target.value)}>
                  <option value="">Select…</option>
                  {WORKOUT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="two-col" style={{ marginBottom: 0 }}>
                <div className="field" style={{ marginBottom: 0 }}><label className="label">Duration (min)</label>
                  <input type="number" onFocus={ev => ev.target.select()} min={1} max={300} value={e.workout_duration ?? ''} onChange={e2 => setEf('workout_duration', e2.target.value === '' ? null : Number(e2.target.value))} /></div>
                <div className="field" style={{ marginBottom: 0 }}><label className="label">Intensity (1–10)</label>
                  <input type="number" onFocus={ev => ev.target.select()} min={1} max={10} value={e.workout_intensity ?? ''} onChange={e2 => setEf('workout_intensity', e2.target.value === '' ? null : Number(e2.target.value))} /></div>
              </div>
            </div>
          )}
          <YesNo label="Enough protein?" value={e.protein_enough} onChange={v => setEf('protein_enough', v)} />
          <YesNo label="Ate junk food?" value={e.ate_junk} onChange={v => setEf('ate_junk', v)} />
          <YesNo label="8+ glasses of water?" value={e.water_enough} onChange={v => setEf('water_enough', v)} />
          <YesNo label="Napped today?" value={e.napped} onChange={v => setEf('napped', v)} />
          {e.napped && (
            <div className="gate-section">
              <div className="two-col" style={{ marginBottom: 0 }}>
                <TimeInput label="Nap time" value={e.nap_time ?? ''} onChange={v => setEf('nap_time', v)} />
                <div className="field" style={{ marginBottom: 0 }}><label className="label">Duration (min)</label>
                  <input type="number" onFocus={ev => ev.target.select()} min={5} max={180} value={e.nap_duration ?? ''} onChange={e2 => setEf('nap_duration', e2.target.value === '' ? null : Number(e2.target.value))} /></div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">💊</span> Medication</div>
          <YesNo label="Medication 1 taken?" value={m.med_1_taken} onChange={v => setMf('med_1_taken', v)} />
          <div style={{ marginBottom: 0 }}>
            <YesNo label="Medication 2 taken?" value={m.med_2_taken} onChange={v => setMf('med_2_taken', v)} />
          </div>
        </div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">⚡</span> Productivity</div>
          <div className="field">
            <label className="label">Work hours</label>
            <input type="number" onFocus={ev => ev.target.select()} min={0} max={24} step={0.5} value={e.work_hours || ''} onChange={e2 => setEf('work_hours', e2.target.value === '' ? 0 : Number(e2.target.value))} />
          </div>
          <Slider label="Overall productivity" value={e.productivity_scale} onChange={v => setEf('productivity_scale', v)} lowLabel="Unproductive" highLabel="Peak" />
          <div style={{ marginBottom: 0 }}>
            <YesNo label="Deep work session?" value={e.deep_work_done} onChange={v => setEf('deep_work_done', v)} />
          </div>
        </div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">📱</span> Lifestyle</div>
          <div className="field">
            <label className="label">Screen time (hours)</label>
            <input type="number" onFocus={ev => ev.target.select()} min={0} max={24} step={0.5} value={e.screen_time_hours || ''} onChange={e2 => setEf('screen_time_hours', e2.target.value === '' ? 0 : Number(e2.target.value))} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label">Caffeine intake {e.caffeine_log.length === 0 && <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>· none</span>}</label>
            {e.caffeine_log.map((entry, i) => (
              <div key={i} className="caffeine-row">
                <input type="number" onFocus={ev => ev.target.select()} min={1} max={10} placeholder="cups" value={entry.cups || ''} onChange={e2 => updateCaffeine(i, { cups: e2.target.value === '' ? 0 : Number(e2.target.value) })} style={{ maxWidth: 80 }} />
                <div style={{ flex: 1 }}>
                  <TimeInput value={entry.time} onChange={v => updateCaffeine(i, { time: v })} />
                </div>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => removeCaffeine(i)}>✕</button>
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={addCaffeine} style={{ marginTop: 4 }}>+ Add caffeine</button>
          </div>
        </div>

        <div className="card">
          <div className="card-title"><span className="card-title-icon">✍️</span> Reflection</div>
          <div className="field">
            <label className="label">Today's win</label>
            <textarea placeholder="Something you're proud of today…" value={e.today_win} onChange={e2 => setEf('today_win', e2.target.value)} />
          </div>
          <div className="field">
            <label className="label">Tomorrow's focus</label>
            <textarea placeholder="Main intention for tomorrow…" value={e.tomorrow_focus} onChange={e2 => setEf('tomorrow_focus', e2.target.value)} />
          </div>
          <Slider label="End-of-day mood" value={e.end_mood} onChange={v => setEf('end_mood', v)} lowLabel="Low" highLabel="Great" />
        </div>

        <button type="submit" className="btn btn-primary btn-full btn-save-sticky" disabled={loading}>
          {loading ? <><span className="spinner" /> Saving…</> : (morningId || eveningId) ? 'Update Day' : 'Save Day'}
        </button>
      </form>
    </div>
  )
}

function calcDuration(bed: string, wake: string): string {
  const [bh, bm] = bed.split(':').map(Number)
  const [wh, wm] = wake.split(':').map(Number)
  let mins = (wh * 60 + wm) - (bh * 60 + bm)
  if (mins < 0) mins += 24 * 60
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}
