import { useEffect, useRef, useState } from 'react'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinName } from './coins.js'
import { useCurrency } from './currency.js'
import { Star } from './FavoriteButton.jsx'
import { useFavorites } from './favorites.js'
import { formatCash, formatVolume } from './format.js'
import HeatMap from './HeatMap.jsx'
import MarketPulse from './MarketPulse.jsx'
import MarketTable from './MarketTable.jsx'
import News from './News.jsx'
import Sentiment from './Sentiment.jsx'
import Sparkline from './Sparkline.jsx'
import { useCandles } from './useCandles.js'

const SNAPSHOT_MS = 15 * 1000
const MOVERS = 4

// Αντίγραφο των τιμών που ανανεώνεται αραιά, ή αμέσως όταν εμφανιστεί νέο νόμισμα
function useSnapshot(tickers) {
  const [snapshot, setSnapshot] = useState(tickers)
  const latest = useRef(tickers)
  const count = Object.keys(tickers).length
  const currency = useCurrency()

  useEffect(() => { latest.current = tickers }, [tickers])
  useEffect(() => {
    setSnapshot(latest.current)
    const timer = setInterval(() => setSnapshot(latest.current), SNAPSHOT_MS)
    return () => clearInterval(timer)
  }, [count, currency])

  return snapshot
}

function Movers({ title, coins, candles, empty }) {
  return (
    <section className="panel p-4 sm:p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-2 -mb-2">
        {coins.map(({ symbol, price, change }) => (
          <li key={symbol}>
            <a href={`#/${symbol}`} className="-mx-2 flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-fill">
              <CoinLogo symbol={symbol} size={36} />
              <span className="min-w-0 grow"><span className="block truncate font-semibold">{coinName(symbol)}</span> <span className="block text-sm text-muted tabular-nums">{formatCash(price)}</span></span>
              <span className="hidden sm:block"><Sparkline candles={candles[symbol]} width={64} /></span>
              <span className="w-24 text-right font-semibold"><Change value={change} /></span>
            </a>
          </li>
        ))}
        {!coins.length && <li className="py-2 text-sm text-muted">{empty}</li>}
      </ul>
    </section>
  )
}

function Favorites({ coins, candles }) {
  return (
    <section aria-labelledby="favorites">
      <h2 id="favorites" className="mb-3 flex items-center gap-2 px-1 text-lg font-semibold"><Star className="size-5" />Τα αγαπημένα σου</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
        {coins.map(({ symbol, price, change }) => (
          <li key={symbol}>
            <a href={`#/${symbol}`} className="panel flex items-center gap-3 p-4 transition-colors hover:bg-fill">
              <CoinLogo symbol={symbol} size={40} />
              <span className="min-w-0 grow"><span className="block truncate font-semibold">{coinName(symbol)}</span> <span className="block text-sm text-muted tabular-nums">{formatCash(price)}</span></span>
              <span className="text-right text-sm font-semibold"><Sparkline candles={candles[symbol]} width={72} /><span className="mt-1 block"><Change value={change} /></span></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Market({ symbols, tickers, rate, theme }) {
  const snapshot = useSnapshot(tickers)
  const candles = useCandles(symbols, 'WEEK')
  const coins = symbols.filter((s) => tickers[s]).map((s) => ({ symbol: s, ...tickers[s] }))
  const favorites = useFavorites().map((s) => coins.find((c) => c.symbol === s)).filter(Boolean)
  const rising = coins.filter((c) => c.change > 0).sort((a, b) => b.change - a.change)
  const falling = coins.filter((c) => c.change < 0).sort((a, b) => a.change - b.change)
  const loading = !coins.length
  const [main, verb] = falling.length > rising.length ? [falling, 'πέφτουν'] : [rising, 'ανεβαίνουν']

  return (
    <main className="rise space-y-5">
      <section className="px-1 pt-3">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h2 className="text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl 2xl:text-7xl">
            {loading ? 'Φόρτωση τιμών…' : `${main.length} από τα ${coins.length} νομίσματα ${main.length === 1 ? verb.replace(/ουν$/, 'ει') : verb}`}
          </h2>
          {rate && <p className="w-full text-muted tabular-nums min-[90rem]:hidden">Ισοτιμία: {rate}</p>}
          <dl className="flex gap-8 text-sm text-muted">
            {[['Άνοδος', rising.length], ['Πτώση', falling.length], ['Όγκος 24ώρου', formatVolume(coins.reduce((sum, c) => sum + c.volume, 0))]].map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd className="text-2xl font-semibold whitespace-nowrap text-ink tabular-nums">{loading ? '–' : value}</dd></div>
            ))}
          </dl>
        </div>
        <div className="mt-6"><MarketPulse symbols={symbols} snapshot={snapshot} tickers={tickers} /></div>
      </section>
      {favorites.length > 0 && <Favorites coins={favorites} candles={candles} />}
      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_25rem]">
        <HeatMap symbols={symbols} sizes={snapshot} tickers={tickers} />
        <div className="order-first grid grid-cols-1 content-start gap-5 md:grid-cols-2 2xl:order-none 2xl:grid-cols-1">
          <Movers title="Μεγαλύτερη άνοδος" coins={rising.slice(0, MOVERS)} candles={candles} empty={loading ? 'Φόρτωση…' : 'Κανένα δεν ανεβαίνει.'} />
          <Movers title="Μεγαλύτερη πτώση" coins={falling.slice(0, MOVERS)} candles={candles} empty={loading ? 'Φόρτωση…' : 'Κανένα δεν πέφτει.'} />
        </div>
      </div>
      <Sentiment theme={theme} />
      <News />
      <MarketTable symbols={symbols} snapshot={snapshot} tickers={tickers} candles={candles} />
    </main>
  )
}
