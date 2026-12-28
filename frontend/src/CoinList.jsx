import { useEffect, useRef, useState } from 'react'
import { fetchCandles } from './api.js'
import Change from './Change.jsx'
import { coinName, ticker } from './coins.js'
import { formatUsd } from './format.js'

const REFRESH_MS = 5 * 60 * 1000
const PARALLEL = 3 // Λίγα αιτήματα μαζί, ώστε να μην καθυστερεί το κεντρικό γράφημα
const W = 72
const H = 28

function Sparkline({ values }) {
  if (!values?.length) return <svg width={W} height={H} aria-hidden="true" />
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const points = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 2 - ((v - min) / span) * (H - 4)}`)
  return (
    <svg width={W} height={H} aria-hidden="true">
      <polyline points={points.join(' ')} fill="none" stroke="var(--series)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

export default function CoinList({ symbols, tickers, selected, onSelect }) {
  const [sparks, setSparks] = useState({})
  const [query, setQuery] = useState('')
  const activeButton = useRef(null)

  // Φέρνει το επιλεγμένο νόμισμα στη μέση της λίστας, χωρίς να μετακινεί τη σελίδα
  useEffect(() => {
    const button = activeButton.current
    const list = button?.parentElement
    list?.scrollTo({
      left: button.offsetLeft - (list.clientWidth - button.offsetWidth) / 2,
      top: button.offsetTop - (list.clientHeight - button.offsetHeight) / 2,
    })
  }, [selected])

  useEffect(() => {
    let stopped = false
    function load() {
      const queue = [...symbols]
      async function worker() {
        while (queue.length && !stopped) {
          const s = queue.shift()
          const candles = await fetchCandles(s, 'DAY').catch(() => null)
          if (candles && !stopped) setSparks((all) => ({ ...all, [s]: candles.map((c) => c.close) }))
        }
      }
      for (let i = 0; i < PARALLEL; i++) worker()
    }
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [symbols])

  const term = query.trim().toLowerCase()
  const visible = symbols.filter((s) => `${coinName(s)} ${ticker(s)}`.toLowerCase().includes(term))

  return (
    <div className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)]">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Αναζήτηση σε ${symbols.length} νομίσματα`}
        aria-label="Αναζήτηση νομίσματος" className="h-10 w-full shrink-0 rounded-md border border-line bg-surface px-3 text-sm placeholder:text-muted" />
      {!visible.length && <p className="px-3 py-2 text-sm text-muted">Δεν βρέθηκε νόμισμα.</p>}
      <nav aria-label="Κρυπτονομίσματα" className="relative flex gap-1 overflow-auto p-1 lg:min-h-0 lg:flex-col">
      {visible.map((s) => {
        const live = tickers[s]
        const active = s === selected
        return (
          <button key={s} ref={active ? activeButton : null} type="button" aria-pressed={active} onClick={() => onSelect(s)}
            className={`grid w-56 shrink-0 cursor-pointer grid-cols-[1fr_auto] items-center gap-x-3 rounded-lg border px-3 py-2.5 text-left transition-colors lg:w-full ${active ? 'border-series bg-surface' : 'border-transparent hover:bg-surface'}`}>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{coinName(s)}</span>
              <span className="block text-xs text-muted">{ticker(s)}</span>
            </span>
            <Sparkline values={sparks[s]} />
            <span className="mt-1 text-sm tabular-nums">{formatUsd(live?.price)}</span>
            <span className="mt-1 text-right text-xs"><Change value={live?.change} /></span>
          </button>
        )
      })}
      </nav>
    </div>
  )
}
