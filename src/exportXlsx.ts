import * as XLSX from 'xlsx'
import type { QueueItem } from './types'

export function exportRatings(items: QueueItem[]): void {
  const header = ['ID', 'Rating', 'Input', 'Variant 1', 'Variant 2']
  const rows = items.map((it) => [
    it.chunkId,
    it.rating ?? '',
    it.input,
    it.variant1,
    it.variant2,
  ])
  const aoa: (string | number)[][] = [header, ...rows]

  const sheet = XLSX.utils.aoa_to_sheet(aoa)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, sheet, 'Ratings')

  const uuid =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

  XLSX.writeFile(wb, `${uuid}.xlsx`, { bookType: 'xlsx' })
}
