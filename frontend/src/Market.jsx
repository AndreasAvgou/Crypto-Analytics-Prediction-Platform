import { useEffect, useRef, useState } from 'react'
import Change from './Change.jsx'
import { coinName } from './coins.js'
import { formatCompact } from './format.js'
import HeatMap from './HeatMap.jsx'
import MarketTable from './MarketTable.jsx'
import { useCandles } from './useCandles.js'

const SNAPSHOT_MS = 15 * 1000
const MOVERS = 3

// Αντίγραφο των τιμών που ανανεώνεται αραιά, ή αμέσως όταν εμφανιστεί νέο νόμισμα
function useSnapshot(tickers) {
  const [snapshot, setSnapshot] = useState(tickers)
  const latest = useRef(tickers)
  const count = Object.keys(tickers).length

  useEffect(() => { latest.current = tickers }, [tickers])
  useEffect(() => {
    setSnapshot(latest.current)
    const timer = setInterval(() => setSnapshot(latest.current), SNAPSHOT_MS)
    return () => clearInterval(timer)
  }, [count])

  return snapshot
}

function Movers({ title, coins, empty }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-4">
      <h2 className="text-sm text-muted">{title}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {coins.map(({ symbol, change }) => (
          <li key={symbol}>
            <a href={`#/${symbol}`} className="flex justify-between gap-3 hover:underline">
              <span className="truncate font-semibold">{coinName(symbol)}</span><Change value={change} />
            </a>
          </li>
        ))}
        {!coins.length && <li className="text-muted">{empty}</li>}
      </ul>
    </section>
  )
}

function Summary({ symbols, tickers }) {
  const coins = symbols.filter((s) => tickers[s]).map((s) => ({ symbol: s, ...tickers[s] }))
  const rising = coins.filter((c) => c.change > 0).sort((a, b) => b.change - a.change)
  const falling = coins.filter((c) => c.change < 0).sort((a, b) => a.change - b.change)
  const flat = coins.length - rising.length - falling.length
  const volume = coins.reduce((sum, c) => sum + c.volume, 0)
  const loading = !coins.length
  return (
    <div className="grid gap-5 md:grid-cols-3">
      <section className="rounded-lg border border-line bg-surface p-4">
        <h2 className="text-sm text-muted">Τελευταίες 24 ώρες</h2>
        <p className="mt-2 flex flex-wrap gap-x-5 text-sm">
          <span><span aria-hidden="true" className="text-good">▲</span> <span className="text-2xl font-semibold">{loading ? '–' : rising.length}</span> ανεβαίνουν</span>
          <span><span aria-hidden="true" className="text-critical">▼</span> <span className="text-2xl font-semibold">{loading ? '–' : falling.length}</span> πέφτουν</span>
        </p>
        <p className="mt-1 text-sm text-muted">
          {flat > 0 && `${flat} χωρίς μεταβολή · `}Όγκος στη Binance {loading ? '–' : formatCompact(volume)} $
        </p>
      </section>
      <Movers title="Μεγαλύτερη άνοδος" coins={rising.slice(0, MOVERS)} empty={loading ? 'Φόρτωση…' : 'Κανένα δεν ανεβαίνει.'} />
      <Movers title="Μεγαλύτερη πτώση" coins={falling.slice(0, MOVERS)} empty={loading ? 'Φόρτωση…' : 'Κανένα δεν πέφτει.'} />
    </div>
  )
}

export default function Market({ symbols, tickers }) {
  const snapshot = useSnapshot(tickers)
  const candles = useCandles(symbols, 'WEEK')
  return (
    <main className="space-y-5">
      <Summary symbols={symbols} tickers={tickers} />
      <HeatMap symbols={symbols} sizes={snapshot} tickers={tickers} />
      <MarketTable symbols={symbols} snapshot={snapshot} tickers={tickers} candles={candles} />
    </main>
  )
}
