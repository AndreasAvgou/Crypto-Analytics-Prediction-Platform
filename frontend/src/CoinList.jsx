import { useEffect, useRef, useState } from 'react'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinName, ticker } from './coins.js'
import { formatUsd } from './format.js'

export default function CoinList({ symbols, tickers, selected, onSelect }) {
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

  const term = query.trim().toLowerCase()
  const visible = symbols.filter((s) => `${coinName(s)} ${ticker(s)}`.toLowerCase().includes(term))

  return (
    <div className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)]">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Αναζήτηση σε ${symbols.length} νομίσματα`}
        aria-label="Αναζήτηση νομίσματος" className="h-11 w-full shrink-0 rounded-2xl bg-surface px-4 text-sm placeholder:text-muted" />
      {!visible.length && <p className="px-3 py-2 text-sm text-muted">Δεν βρέθηκε νόμισμα.</p>}
      <nav aria-label="Κρυπτονομίσματα" className="relative flex gap-1 overflow-auto p-1 lg:min-h-0 lg:flex-col">
      {visible.map((s) => {
        const live = tickers[s]
        const active = s === selected
        return (
          <button key={s} ref={active ? activeButton : null} type="button" aria-pressed={active} onClick={() => onSelect(s)}
            className={`grid w-60 shrink-0 cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-2xl px-3 py-2.5 text-left transition-colors lg:w-full ${active ? 'bg-ink text-page' : 'hover:bg-surface'}`}>
            <CoinLogo symbol={s} size={34} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{coinName(s)}</span>
              <span className={`block text-xs ${active ? '' : 'text-muted'}`}>{ticker(s)}</span>
            </span>
            <span className="text-right text-sm tabular-nums">
              <span className="block font-semibold">{formatUsd(live?.price)}</span>
              <span className="block text-xs"><Change value={live?.change} plain={active} /></span>
            </span>
          </button>
        )
      })}
      </nav>
    </div>
  )
}
