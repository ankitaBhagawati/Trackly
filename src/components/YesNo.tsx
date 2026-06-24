interface Props { label: string; value: boolean | null; onChange: (v: boolean) => void }

export default function YesNo({ label, value, onChange }: Props) {
  return (
    <div className="field">
      <label className="label">{label}</label>
      <div className="toggle-group">
        <button type="button" className={`toggle-btn${value === true ? ' selected-yes' : ''}`} onClick={() => onChange(true)}>Yes</button>
        <button type="button" className={`toggle-btn${value === false ? ' selected-no' : ''}`} onClick={() => onChange(false)}>No</button>
      </div>
    </div>
  )
}
