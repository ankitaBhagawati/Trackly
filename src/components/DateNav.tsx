import { formatDisplayDate, prevDay, nextDay, isToday, toLocalDateString } from '../lib/dateUtils'

interface Props { date: string; onChange: (d: string) => void }

export default function DateNav({ date, onChange }: Props) {
  const today = toLocalDateString(new Date())
  return (
    <div className="date-nav">
      <button className="date-nav-btn" onClick={() => onChange(prevDay(date))}>‹</button>
      <span className="date-label">{formatDisplayDate(date)}</span>
      {isToday(date) && <span className="today-badge">Today</span>}
      <button className="date-nav-btn" onClick={() => onChange(nextDay(date))} disabled={date >= today}>›</button>
    </div>
  )
}
