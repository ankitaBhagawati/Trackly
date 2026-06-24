interface Props {
  label: string; value: number; onChange: (v: number) => void
  min?: number; max?: number; lowLabel?: string; highLabel?: string
}

export default function Slider({ label, value, onChange, min = 1, max = 10, lowLabel = 'Low', highLabel = 'High' }: Props) {
  const pct = ((value - min) / (max - min)) * 100
  const color = pct >= 70 ? 'var(--accent)' : pct >= 40 ? 'var(--primary)' : 'var(--secondary)'
  return (
    <div className="field">
      <label className="label">{label}</label>
      <div className="slider-row">
        <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} />
        <span className="slider-val" style={{ color }}>{value}</span>
      </div>
      <div className="slider-labels"><span>{lowLabel}</span><span>{highLabel}</span></div>
    </div>
  )
}
