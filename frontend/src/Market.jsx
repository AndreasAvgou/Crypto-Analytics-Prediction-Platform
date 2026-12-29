import { useEffect, useRef, useState } from 'react'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinName } from './coins.js'
import { formatCompact } from './format.js'
import HeatMap from './HeatMap.jsx'
import MarketTable from './MarketTable.jsx'
import { useCandles } from './useCandles.js'

const SNAPSHOT_MS = 15 * 1000
const MOVERS = 4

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
    <div className="min-w-0">
      <h3 className="mb-2 text-sm">{title}</h3>
      <ul className="space-y-1.5">
        {coins.map(({ symbol, change }) => (
          <li key={symbol}>
            <a href={`#/${symbol}`} className="flex items-center gap-2.5 rounded-xl bg-black/15 p-2 pr-3 transition-colors hover:bg-black/30">
              <CoinLogo symbol={symbol} size={30} />
              <span className="min-w-0 grow truncate font-semibold">{coinName(symbol)}</span>
              <span className="font-bold"><Change value={change} plain /></span>
            </a>
          </li>
        ))}
        {!coins.length && <li className="text-sm">{empty}</li>}
      </ul>
    </div>
  )
}

// Το χρώμα της κεφαλίδας δείχνει προς τα πού πάνε τα περισσότερα νομίσματα
function Summary({ symbols, tickers }) {
  const coins = symbols.filter((s) => tickers[s]).map((s) => ({ symbol: s, ...tickers[s] }))
  const rising = coins.filter((c) => c.change > 0).sort((a, b) => b.change - a.change)
  const falling = coins.filter((c) => c.change < 0).sort((a, b) => a.change - b.change)
  const flat = coins.length - rising.length - falling.length
  const volume = coins.reduce((sum, c) => sum + c.volume, 0)
  const loading = !coins.length
  const mood = rising.length > falling.length ? 'up' : rising.length < falling.length ? 'down' : 'flat'
  const [main, verb] = mood === 'down' ? [falling, 'πέφτουν'] : [rising, 'ανεβαίνουν']
  return (
    <section className="band grid gap-x-10 gap-y-7 rounded-3xl p-5 text-white transition-colors duration-700 sm:p-8 lg:grid-cols-[1.1fr_1fr]" style={{ background: `var(--mood-${mood})` }}>
      <div className="flex flex-col justify-between gap-7">
        <div>
          <p className="text-sm">Τελευταίες 24 ώρες</p>
          <h2 className="mt-2 text-4xl leading-[1.05] font-bold text-balance sm:text-5xl">
            {loading ? 'Φόρτωση τιμών…' : `${main.length} από τα ${coins.length} νομίσματα ${main.length === 1 ? verb.replace(/ουν$/, 'ει') : verb}`}
          </h2>
        </div>
        <div>
          <div className="flex h-4 gap-1" role="img" aria-label={`${rising.length} ανεβαίνουν, ${flat} χωρίς μεταβολή, ${falling.length} πέφτουν`}>
            {[[rising.length, 'bg-white'], [flat, 'bg-white/50'], [falling.length, 'bg-black/35']].map(([n, color], i) => n > 0 && (
              <span key={i} className={`rounded-full transition-[flex-grow] duration-700 ${color}`} style={{ flexGrow: n, flexBasis: 0 }} />
            ))}
          </div>
          <p className="mt-2.5 flex flex-wrap justify-between gap-x-5 text-sm">
            <span>▲ {rising.length} σε άνοδο</span>
            {flat > 0 && <span>{flat} χωρίς μεταβολή</span>}
            <span>▼ {falling.length} σε πτώση</span>
          </p>
          <p className="mt-4 text-sm">Συναλλαγές στη Binance: <span className="font-bold">{loading ? '–' : formatCompact(volume)} $</span></p>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Movers title="Μεγαλύτερη άνοδος" coins={rising.slice(0, MOVERS)} empty={loading ? 'Φόρτωση…' : 'Κανένα δεν ανεβαίνει.'} />
        <Movers title="Μεγαλύτερη πτώση" coins={falling.slice(0, MOVERS)} empty={loading ? 'Φόρτωση…' : 'Κανένα δεν πέφτει.'} />
      </div>
    </section>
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
