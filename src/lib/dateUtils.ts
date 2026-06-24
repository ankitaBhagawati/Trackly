export function toLocalDateString(date: Date): string {
  return date.toLocaleDateString('en-CA') // YYYY-MM-DD in local time
}

export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

export function prevDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() - 1)
  return toLocalDateString(date)
}

export function nextDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + 1)
  return toLocalDateString(date)
}

export function isToday(dateStr: string): boolean {
  return dateStr === toLocalDateString(new Date())
}
