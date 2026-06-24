import type { Range } from '../lib/range'
import { RANGE_LABEL } from '../lib/range'

const ORDER: Range[] = ['1d', '1w', '1m']

export default function RangeToggle({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div className="tab-bar" style={{ maxWidth: 320 }}>
      {ORDER.map(r => (
        <button key={r} className={`tab-btn${value === r ? ' active' : ''}`} onClick={() => onChange(r)}>
          {RANGE_LABEL[r]}
        </button>
      ))}
    </div>
  )
}
