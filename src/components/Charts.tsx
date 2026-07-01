export interface Point { label: string; value: number | null }

const W = 340
const H = 150
const PAD_L = 28
const PAD_R = 10
const PAD_T = 14
const PAD_B = 24

function scaleX(i: number, n: number) {
  if (n <= 1) return PAD_L + (W - PAD_L - PAD_R) / 2
  return PAD_L + (i / (n - 1)) * (W - PAD_L - PAD_R)
}
function scaleY(v: number, min: number, max: number) {
  const t = max === min ? 0.5 : (v - min) / (max - min)
  return PAD_T + (1 - t) * (H - PAD_T - PAD_B)
}

function gridLabels(data: Point[]) {
  // show first, middle, last x labels to avoid clutter
  const n = data.length
  if (n === 0) return []
  const idx = n <= 4 ? data.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1]
  return idx.map(i => ({ i, label: data[i].label }))
}

export interface RefLine { value: number; label?: string; color?: string }

export function LineChart({ data, color = 'var(--primary)', min = 1, max = 10, unit = '', refLine, yFormat, height = H }: {
  data: Point[]; color?: string; min?: number; max?: number; unit?: string
  refLine?: RefLine          // optional dashed horizontal target line
  yFormat?: (v: number) => string // format y-axis tick labels (default: rounded int)
  height?: number            // viewBox height; smaller = shorter/wider chart at 100% width
}) {
  // Local y-scale so a custom height doesn't affect the shared BarChart.
  const sy = (v: number) => {
    const t = max === min ? 0.5 : (v - min) / (max - min)
    return PAD_T + (1 - t) * (height - PAD_T - PAD_B)
  }
  const pts = data.map((d, i) => ({ ...d, x: scaleX(i, data.length), y: d.value == null ? null : sy(d.value) }))
  const valid = pts.filter(p => p.y != null) as { x: number; y: number; value: number }[]
  const path = valid.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const area = valid.length
    ? `${path} L ${valid[valid.length - 1].x.toFixed(1)} ${height - PAD_B} L ${valid[0].x.toFixed(1)} ${height - PAD_B} Z`
    : ''
  const gid = `g-${Math.random().toString(36).slice(2, 8)}`
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map(t => {
        const y = PAD_T + t * (height - PAD_T - PAD_B)
        const raw = max - t * (max - min)
        const v = yFormat ? yFormat(raw) : String(Math.round(raw))
        return (
          <g key={t}>
            <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="var(--border)" strokeWidth="1" />
            <text x={PAD_L - 6} y={y + 3} textAnchor="end" fontSize="9" fill="var(--text-3)">{v}</text>
          </g>
        )
      })}
      {refLine && refLine.value >= min && refLine.value <= max && (() => {
        const y = sy(refLine.value)
        const rc = refLine.color ?? 'var(--accent)'
        return (
          <g>
            <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke={rc} strokeWidth="1.5" strokeDasharray="4 3" />
            {refLine.label && <text x={W - PAD_R} y={y - 4} textAnchor="end" fontSize="9" fill={rc}>{refLine.label}</text>}
          </g>
        )
      })()}
      {area && <path d={area} fill={`url(#${gid})`} />}
      {path && <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      {valid.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill="var(--surface-1)" stroke={color} strokeWidth="2" />)}
      {gridLabels(data).map(({ i, label }) => (
        <text key={i} x={scaleX(i, data.length)} y={height - 7} textAnchor="middle" fontSize="9" fill="var(--text-3)">{label}</text>
      ))}
      {valid.length === 0 && <text x={W / 2} y={height / 2} textAnchor="middle" fontSize="11" fill="var(--text-3)">No data</text>}
      {unit && <text x={W - PAD_R} y={11} textAnchor="end" fontSize="9" fill="var(--text-3)">{unit}</text>}
    </svg>
  )
}

export function BarChart({ data, color = 'var(--secondary)', max, unit = '' }: {
  data: Point[]; color?: string; max?: number; unit?: string
}) {
  const vals = data.map(d => d.value ?? 0)
  const top = max ?? Math.max(1, ...vals)
  const n = data.length
  const slot = (W - PAD_L - PAD_R) / Math.max(1, n)
  const bw = Math.min(26, slot * 0.6)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
      {[0, 0.5, 1].map(t => {
        const y = PAD_T + t * (H - PAD_T - PAD_B)
        const v = (top - t * top)
        return (
          <g key={t}>
            <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="var(--border)" strokeWidth="1" />
            <text x={PAD_L - 6} y={y + 3} textAnchor="end" fontSize="9" fill="var(--text-3)">{v % 1 === 0 ? v : v.toFixed(1)}</text>
          </g>
        )
      })}
      {data.map((d, i) => {
        const v = d.value ?? 0
        const h = top === 0 ? 0 : (v / top) * (H - PAD_T - PAD_B)
        const x = PAD_L + i * slot + (slot - bw) / 2
        const y = H - PAD_B - h
        return <rect key={i} x={x} y={y} width={bw} height={h} rx="3" fill={color} opacity={d.value == null ? 0.2 : 0.85} />
      })}
      {gridLabels(data).map(({ i, label }) => (
        <text key={i} x={PAD_L + i * slot + slot / 2} y={H - 7} textAnchor="middle" fontSize="9" fill="var(--text-3)">{label}</text>
      ))}
      {unit && <text x={W - PAD_R} y={11} textAnchor="end" fontSize="9" fill="var(--text-3)">{unit}</text>}
    </svg>
  )
}
