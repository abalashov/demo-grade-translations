import * as XLSX from 'xlsx'
import type { QueueItem } from './types'

export async function parseXlsxFile(file: File): Promise<QueueItem[]> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) return []
  const sheet = wb.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  })

  const items: QueueItem[] = []
  const startIdx = 1
  for (let i = startIdx; i < rows.length; i++) {
    const row = rows[i]
    const chunkId = String(row[0] ?? '').trim()
    const input = String(row[1] ?? '').trim()
    const variant1 = String(row[2] ?? '').trim()
    const variant2 = String(row[3] ?? '').trim()
    if (!chunkId && !input && !variant1 && !variant2) continue
    items.push({
      id: `row-${i}-${Math.random().toString(36).slice(2, 8)}`,
      chunkId,
      input,
      variant1,
      variant2,
      rating: null,
    })
  }

  return items
}
