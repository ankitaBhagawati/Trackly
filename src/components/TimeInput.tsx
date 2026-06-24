interface Props { label?: string; value: string; onChange: (v: string) => void }

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1)
const MINUTES = Array.from({ length: 60 }, (_, i) => i)
const pad = (n: number) => String(n).padStart(2, '0')

function parse(v: string): { h: string; m: string; ap: 'AM' | 'PM' } {
  if (!v) return { h: '', m: '', ap: 'AM' }
  const [H, M] = v.split(':').map(Number)
  const ap: 'AM' | 'PM' = H >= 12 ? 'PM' : 'AM'
  let h = H % 12
  if (h === 0) h = 12
  return { h: String(h), m: String(M), ap }
}

function build(h: string, m: string, ap: 'AM' | 'PM'): string {
  if (h === '') return ''
  let H = Number(h) % 12
  if (ap === 'PM') H += 12
  return `${pad(H)}:${pad(Number(m))}`
}

export default function TimeInput({ label, value, onChange }: Props) {
  const { h, m, ap } = parse(value)
  const emit = (nh: string, nm: string, nap: 'AM' | 'PM') => {
    if (nh === '') { onChange(''); return }
    onChange(build(nh, nm === '' ? '0' : nm, nap))
  }
  return (
    <div className="field" style={{ marginBottom: 0 }}>
      {label && <label className="label">{label}</label>}
      <div className="time-select-group">
        <select className="time-select" value={h} onChange={e => emit(e.target.value, m, ap)} aria-label="Hour">
          <option value="">––</option>
          {HOURS.map(x => <option key={x} value={x}>{pad(x)}</option>)}
        </select>
        <span className="time-colon">:</span>
        <select className="time-select" value={m} onChange={e => emit(h, e.target.value, ap)} aria-label="Minute">
          <option value="">––</option>
          {MINUTES.map(x => <option key={x} value={x}>{pad(x)}</option>)}
        </select>
        <select className="time-select time-ampm" value={ap} onChange={e => emit(h, m, e.target.value as 'AM' | 'PM')} aria-label="AM or PM">
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    </div>
  )
}
