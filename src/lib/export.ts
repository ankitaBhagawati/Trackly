import type { MorningLog, EveningLog } from '../types'
import type { Range } from './range'

function flattenRow(row: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(row)) {
    if (v === null || v === undefined) {
      out[k] = ''
    } else if (Array.isArray(v)) {
      out[k] = JSON.stringify(v)
    } else if (typeof v === 'object') {
      out[k] = JSON.stringify(v)
    } else {
      out[k] = String(v)
    }
  }
  return out
}

function prefix(row: Record<string, unknown>, p: string): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    if (k === 'log_date') continue
    out[p + k] = v
  }
  return out
}

function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return ''
  const flattened = rows.map(flattenRow)
  const headerSet = new Set<string>()
  for (const row of flattened) for (const k of Object.keys(row)) headerSet.add(k)
  const headers = [...headerSet]
  const lines = [
    headers.join(','),
    ...flattened.map(row =>
      headers.map(h => {
        const val = row[h] ?? ''
        return val.includes(',') || val.includes('"') || val.includes('\n')
          ? `"${val.replace(/"/g, '""')}"`
          : val
      }).join(',')
    )
  ]
  return lines.join('\n')
}

export function downloadCSV(
  morning: MorningLog[],
  evening: EveningLog[],
  range: Range
) {
  // Merge morning + evening into one row per date — a single unified daily sheet.
  const byDate = new Map<string, Record<string, unknown>>()
  const strip = (o: Record<string, unknown>) => {
    const { id, user_id, created_at, updated_at, ...rest } = o
    void id; void user_id; void created_at; void updated_at
    return rest
  }
  for (const m of morning) {
    const r = strip(m as unknown as Record<string, unknown>)
    byDate.set(m.log_date, { log_date: m.log_date, ...prefix(r, 'm_') })
  }
  for (const e of evening) {
    const r = strip(e as unknown as Record<string, unknown>)
    const existing = byDate.get(e.log_date) ?? { log_date: e.log_date }
    byDate.set(e.log_date, { ...existing, ...prefix(r, 'e_') })
  }
  const daily = [...byDate.values()].sort((a, b) =>
    String(a.log_date) < String(b.log_date) ? 1 : -1)

  const combined = toCSV(daily)

  const blob = new Blob([combined], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `trackly_${range}_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
