import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { parseXlsxFile } from './parseXlsx'
import { exportRatings } from './exportXlsx'
import type { QueueItem, Rating } from './types'

const RATING_VALUES: Rating[] = [-2, -1, 0, 1, 2]

function abbreviate(text: string, n = 60): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= n) return t
  return t.slice(0, n - 1).trimEnd() + '…'
}

export default function App() {
  const [items, setItems] = useState<QueueItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const sidebarRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  const selectedItem = useMemo(
    () => items.find((it) => it.id === selectedId) ?? null,
    [items, selectedId],
  )

  const scrollIntoView = useCallback((id: string) => {
    const el = sidebarRefs.current.get(id)
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  useEffect(() => {
    if (selectedId) scrollIntoView(selectedId)
  }, [selectedId, scrollIntoView])

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const file = Array.from(files).find((f) =>
      f.name.toLowerCase().endsWith('.xlsx'),
    )
    if (!file) {
      setUploadError('Please drop an .xlsx file.')
      return
    }
    try {
      const parsed = await parseXlsxFile(file)
      if (parsed.length === 0) {
        setUploadError('No usable rows found. Expected columns A/B/C.')
        return
      }
      setItems(parsed)
      setSelectedId(parsed[0].id)
      setUploadError(null)
    } catch (err) {
      console.error(err)
      setUploadError(
        err instanceof Error ? err.message : 'Failed to parse file.',
      )
    }
  }, [])

  const commitRating = useCallback(
    (rating: Rating) => {
      if (!selectedItem) return
      const nextItems = items.map((it) =>
        it.id === selectedItem.id ? { ...it, rating } : it,
      )
      setItems(nextItems)

      const n = nextItems.length
      const startIdx = nextItems.findIndex((it) => it.id === selectedItem.id)
      for (let step = 1; step <= n; step++) {
        const candidate = nextItems[(startIdx + step) % n]
        if (candidate.rating === null && candidate.id !== selectedItem.id) {
          setSelectedId(candidate.id)
          return
        }
      }
    },
    [items, selectedItem],
  )

  return (
    <div className="grid h-full grid-cols-[15%_1fr]">
      <Sidebar
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onExport={() => exportRatings(items)}
        registerRef={(id, el) => {
          if (el) sidebarRefs.current.set(id, el)
          else sidebarRefs.current.delete(id)
        }}
      />

      <main className="flex min-h-0 flex-col gap-4 overflow-y-auto p-6">
        <header className="flex items-baseline justify-between">
          <h1 className="text-xl font-semibold">Translation Rating</h1>
          <div className="text-sm text-slate-500">
            {items.length > 0
              ? `${items.filter((i) => i.rating !== null).length} / ${items.length} rated`
              : 'No file loaded'}
          </div>
        </header>

        {selectedItem ? (
          <RatingPanel item={selectedItem} onCommit={commitRating} />
        ) : (
          <div className="rounded border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            Drop an XLSX file below to begin. Expected columns: A = chunk ID,
            B = input passage, C = Variant 1, D = Variant 2.
          </div>
        )}

        <DropZone
          dragOver={dragOver}
          setDragOver={setDragOver}
          onFiles={handleFiles}
          error={uploadError}
        />
      </main>
    </div>
  )
}

function Sidebar({
  items,
  selectedId,
  onSelect,
  onExport,
  registerRef,
}: {
  items: QueueItem[]
  selectedId: string | null
  onSelect: (id: string) => void
  onExport: () => void
  registerRef: (id: string, el: HTMLButtonElement | null) => void
}) {
  const ratedCount = items.filter((it) => it.rating !== null).length
  return (
    <aside className="flex min-h-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Queue ({items.length})
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="p-3 text-xs text-slate-400">No items yet.</div>
        ) : (
          <ul className="flex flex-col">
            {items.map((item, idx) => {
              const isSelected = item.id === selectedId
              const isRated = item.rating !== null
              return (
                <li key={item.id}>
                  <button
                    ref={(el) => registerRef(item.id, el)}
                    onClick={() => onSelect(item.id)}
                    className={[
                      'relative flex w-full items-start gap-2 border-b border-slate-100 px-3 py-2 text-left text-xs transition-colors',
                      isSelected
                        ? 'bg-green-50'
                        : 'bg-white hover:bg-slate-50',
                    ].join(' ')}
                    style={
                      isSelected
                        ? { boxShadow: 'inset 4px 0 0 0 #16a34a' }
                        : undefined
                    }
                  >
                    <span
                      className={[
                        'mt-0.5 inline-flex h-4 w-4 flex-none items-center justify-center rounded-sm text-[11px] font-bold',
                        isRated
                          ? 'bg-green-500 text-white'
                          : 'bg-slate-200 text-transparent',
                      ].join(' ')}
                      aria-hidden
                    >
                      ✓
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[10px] uppercase tracking-wide text-slate-400">
                        #{idx + 1}
                        {item.chunkId ? ` · id ${item.chunkId}` : ''}
                        {isRated ? ` · ${formatRating(item.rating!)}` : ''}
                      </span>
                      <span className="line-clamp-2 break-words text-[10px] leading-snug text-slate-500">
                        {abbreviate(item.input, 40)}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="border-t border-slate-200 bg-white p-2">
        <button
          type="button"
          onClick={onExport}
          disabled={ratedCount === 0}
          title={
            ratedCount === 0
              ? 'Rate at least one item before exporting'
              : 'Download an .xlsx with all current ratings'
          }
          className={[
            'w-full rounded px-3 py-2 text-xs font-semibold transition-colors',
            ratedCount === 0
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : 'bg-slate-900 text-white hover:bg-slate-800',
          ].join(' ')}
        >
          Export ({ratedCount}/{items.length})
        </button>
      </div>
    </aside>
  )
}

function formatRating(r: Rating): string {
  return r > 0 ? `+${r}` : String(r)
}

function RatingPanel({
  item,
  onCommit,
}: {
  item: QueueItem
  onCommit: (r: Rating) => void
}) {
  const [pending, setPending] = useState<Rating>(item.rating ?? 0)

  useEffect(() => {
    setPending(item.rating ?? 0)
  }, [item.id, item.rating])

  const isDirty = item.rating === null || pending !== item.rating
  const buttonLabel =
    item.rating === null ? 'Submit rating' : 'Update rating'

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded border border-slate-200 bg-slate-100 p-4">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Input passage
        </div>
        <div className="whitespace-pre-wrap text-slate-800">{item.input}</div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <VariantBox label="Variant 1" tone="indigo" text={item.variant1} />
        <VariantBox label="Variant 2" tone="amber" text={item.variant2} />

        <div className="col-span-2 flex flex-col gap-2 pt-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Rating
            </div>
            <div className="flex items-center gap-2">
              <div
                className={[
                  'rounded px-2 py-0.5 text-xs font-semibold',
                  item.rating === null
                    ? 'bg-slate-100 text-slate-500'
                    : 'bg-green-100 text-green-800',
                ].join(' ')}
              >
                {item.rating === null
                  ? 'Not rated'
                  : `Committed: ${formatRating(item.rating)}`}
              </div>
              <div className="rounded bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
                Pending: {formatRating(pending)}
              </div>
            </div>
          </div>
          <input
            type="range"
            min={-2}
            max={2}
            step={1}
            value={pending}
            onChange={(e) => setPending(Number(e.target.value) as Rating)}
            className="w-full accent-green-600"
          />
          <div className="flex w-full justify-between text-xs text-slate-500">
            {RATING_VALUES.map((v) => (
              <span key={v} className="w-0 text-center">
                <span className="inline-block -translate-x-1/2">
                  {formatRating(v)}
                </span>
              </span>
            ))}
          </div>
          <div className="flex justify-between text-[10px] uppercase tracking-wide text-slate-400">
            <span>Variant 1 better</span>
            <span>Equal</span>
            <span>Variant 2 better</span>
          </div>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => onCommit(pending)}
              disabled={!isDirty}
              className={[
                'rounded px-4 py-2 text-sm font-semibold transition-colors',
                isDirty
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'cursor-not-allowed bg-slate-200 text-slate-400',
              ].join(' ')}
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function VariantBox({
  label,
  tone,
  text,
}: {
  label: string
  tone: 'indigo' | 'amber'
  text: string
}) {
  const bg = tone === 'indigo' ? 'bg-indigo-50' : 'bg-amber-50'
  const border = tone === 'indigo' ? 'border-indigo-200' : 'border-amber-200'
  const tag = tone === 'indigo' ? 'text-indigo-700' : 'text-amber-800'
  return (
    <div className={`rounded border ${border} ${bg} p-4`}>
      <div className={`mb-1 text-xs font-semibold uppercase tracking-wide ${tag}`}>
        {label}
      </div>
      <div className="whitespace-pre-wrap text-slate-800">{text}</div>
    </div>
  )
}

function DropZone({
  dragOver,
  setDragOver,
  onFiles,
  error,
}: {
  dragOver: boolean
  setDragOver: (b: boolean) => void
  onFiles: (files: FileList | File[]) => void
  error: string | null
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="mt-2">
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (e.dataTransfer.files?.length) onFiles(e.dataTransfer.files)
        }}
        className={[
          'flex cursor-pointer flex-col items-center justify-center gap-1 rounded border-2 border-dashed p-6 text-sm transition-colors',
          dragOver
            ? 'border-green-500 bg-green-50 text-green-700'
            : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400',
        ].join(' ')}
      >
        <span className="font-medium">
          Drop an .xlsx file here, or click to choose
        </span>
        <span className="text-xs text-slate-400">
          Columns: A = chunk ID · B = input · C = Variant 1 · D = Variant 2
        </span>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) onFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </label>
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
    </div>
  )
}
