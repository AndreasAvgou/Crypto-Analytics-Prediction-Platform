import { useEffect, useMemo, useState } from 'react'
import { fetchCandles } from './api.js'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinAccent, coinName, ticker } from './coins.js'
import FavoriteButton from './FavoriteButton.jsx'
import Converter from './Converter.jsx'
import { useCurrency } from './currency.js'
import ForecastPanel from './ForecastPanel.jsx'
import { digitsFor, formatDate, formatDateTime, formatPrice, formatCash, formatVolume } from './format.js'
import { INDICATORS, WARMUP } from './indicators.js'
import News from './News.jsx'
import PriceChart from './PriceChart.jsx'
import { inRange, RANGES } from './ranges.js'
import RollingNumber from './RollingNumber.jsx'
import Segmented from './Segmented.jsx'
import VolatilityCheck from './VolatilityCheck.jsx'
import VolatilityPanel from './VolatilityPanel.jsx'

const REFRESH_MS = 60 * 1000
const TYPES = [['line', 'Γραμμή'], ['candles', 'Κεριά']]

// Κατεβάζει τα κεριά που δείχνει το γράφημα, χωρίς να αποθηκεύεται κάτι στην εφαρμογή
function downloadCsv(symbol, range, currency, candles) {
  const rows = candles.map((c) => [new Date(c.time * 1000).toISOString(), c.open, c.high, c.low, c.close, c.volume].join(','))
  const url = URL.createObjectURL(new Blob([['Time,Open,High,Low,Close,Volume', ...rows].join('\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: `${ticker(symbol)}_${currency}_${range}.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function savedIndicators() {
  try {
    const saved = JSON.parse(localStorage.getItem('indicators'))
    if (Array.isArray(saved)) return saved.filter((id) => INDICATORS.some((i) => i.id === id))
  } catch { /* Κατεστραμμένη ρύθμιση: ισχύει η προεπιλογή */ }
  return ['volume']
}

// Πού βρίσκεται η τιμή ανάμεσα στο χαμηλό και το υψηλό του 24ώρου
function DayRange({ live, digits }) {
  const position = live && live.high > live.low ? ((live.price - live.low) / (live.high - live.low)) * 100 : 50
  return (
    <div className="text-sm tabular-nums">
      <div className="flex justify-between gap-4 text-muted"><span>Χαμηλό 24ώρου</span><span>Υψηλό 24ώρου</span></div>
      <div className="mt-1 flex justify-between gap-4 text-lg font-semibold"><span>{formatCash(live?.low, digits)}</span><span>{formatCash(live?.high, digits)}</span></div>
      <div className="relative mt-3 h-1.5 rounded-full bg-fill-strong">
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.min(100, Math.max(0, position))}%` }} />
        <div className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-surface transition-[left] duration-500"
          style={{ left: `${Math.min(100, Math.max(0, position))}%` }} />
      </div>
    </div>
  )
}

export default function Dashboard({ symbol, symbols, tickers, euro, theme }) {
  const live = tickers[symbol]
  const [range, setRange] = useState('DAY')
  const [type, setType] = useState('line')
  const [indicators, setIndicators] = useState(savedIndicators)
  const [chart, setChart] = useState({ history: null, loading: true, failed: false })
  const currency = useCurrency()
  const [attempt, setAttempt] = useState(0)
  const [forecast, setForecast] = useState(null)
  const [band, setBand] = useState(null) // Όρια διακύμανσης, όταν φαίνονται στο γράφημα

  useEffect(() => {
    let stopped = false
    setChart((c) => ({ ...c, loading: true, failed: false }))
    const load = () => fetchCandles(symbol, range, WARMUP)
      .then((history) => { if (!stopped) setChart({ history, range, currency, loading: false, failed: false }) })
    load().catch(() => { if (!stopped) setChart((c) => ({ ...c, loading: false, failed: true })) })
    // Ο όγκος και τα νέα κεριά δεν έρχονται με τη ζωντανή τιμή. Αν αποτύχει μια ανανέωση, μένουν τα προηγούμενα.
    const timer = setInterval(() => load().catch(() => {}), REFRESH_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [symbol, range, attempt, currency])

  // Ό,τι έχει μπει στο γράφημα είναι ποσό στο προηγούμενο νόμισμα
  useEffect(() => { setForecast(null); setBand(null) }, [currency])

  const { loading, failed } = chart
  const history = chart.currency === currency ? chart.history : null
  const candles = useMemo(() => history && inRange(history, chart.range), [history, chart.range])
  const price = live?.price ?? candles?.at(-1).close
  const digits = digitsFor(price ?? 1)
  const first = candles?.[0].open

  function toggleIndicator(id) {
    const next = indicators.includes(id) ? indicators.filter((i) => i !== id) : [...indicators, id]
    localStorage.setItem('indicators', JSON.stringify(next))
    setIndicators(next)
  }

  return (
    <main className="rise @container min-w-0 space-y-5">
      <section className="grid items-end gap-x-10 gap-y-6 px-1 pt-2 pb-1 @4xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <CoinLogo symbol={symbol} size={56} className="hero-logo" />
            <h2 className="min-w-0 flex-1 @lg:flex-none"><span className="block truncate text-2xl leading-tight font-semibold">{coinName(symbol)}</span> <span className="text-sm text-muted">{ticker(symbol)} / {currency === 'EUR' ? 'EUR' : 'USDT'}</span></h2>
            <FavoriteButton symbol={symbol} className="size-10 bg-fill text-muted hover:bg-fill-strong" />
            <div className="flex w-full gap-2 @lg:ml-auto @lg:w-auto @4xl:ml-0">
              {[['Σύγκριση', `#/compare/${symbol},${symbol === 'BTCUSDT' ? 'ETHUSDT' : 'BTCUSDT'}`], ['DCA', `#/dca/${symbol}`]].map(([label, href]) => (
                <a key={label} href={href} className="inline-flex h-10 items-center rounded-xl bg-fill px-4 text-sm font-medium transition-colors hover:bg-fill-strong">{label}</a>
              ))}
            </div>
          </div>
          <p className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-2">
            <span className="text-5xl font-semibold tracking-[-0.045em] sm:text-7xl 2xl:text-8xl"><RollingNumber text={formatCash(price, digits)} /></span>
            <span className="mb-2 rounded-xl bg-fill px-3 py-1.5 text-lg font-semibold sm:mb-3"><Change value={live?.change} /> <span className="text-sm font-normal text-muted">24 ώρες</span></span>
          </p>
        </div>
        <div className="space-y-5">
          <p className="flex items-baseline justify-between gap-4 text-sm text-muted">Όγκος 24ώρου <span className="text-lg font-semibold text-ink tabular-nums">{formatVolume(live?.volume)}</span></p>
          <DayRange live={live} digits={digits} />
        </div>
      </section>

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_24rem]">
      <section className="panel p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Segmented label="Διάστημα" options={RANGES} value={range} onChange={setRange} />
          <Segmented label="Τύπος γραφήματος" options={TYPES} value={type} onChange={setType} />
          <div role="group" aria-label="Δείκτες" className="flex flex-wrap gap-1">
            {INDICATORS.map(({ id, label, title }) => (
              <button key={id} type="button" title={title} aria-pressed={indicators.includes(id)} onClick={() => toggleIndicator(id)}
                className={`h-10 cursor-pointer rounded-xl border-2 px-3 text-sm transition-colors ${indicators.includes(id) ? 'border-ink text-ink' : 'border-transparent bg-fill text-muted hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
          {candles && <span className="ml-auto text-sm"><Change value={price / first - 1} /> <span className="text-muted">στο διάστημα</span></span>}
        </div>
        {failed ? (
          <div className="flex h-96 flex-col items-center justify-center gap-3 text-sm">
            <p>Δεν φορτώθηκε το ιστορικό τιμών.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl bg-fill px-4 hover:bg-fill-strong">Δοκίμασε ξανά</button>
          </div>
        ) : candles ? (
          <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <PriceChart history={history} from={candles[0].time} view={chart.range} indicators={indicators} type={type} theme={theme} digits={digits} livePrice={loading ? null : live?.price} forecast={forecast} band={band} accent={coinAccent(symbol, theme)} />
          </div>
        ) : <div className="skeleton h-[31rem]"><span className="sr-only">Φόρτωση…</span></div>}
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3 text-sm">
          {candles && (
            <details className="min-w-0 grow">
              <summary className="cursor-pointer text-muted">Προβολή σε πίνακα</summary>
              <div className="mt-3 max-h-72 overflow-auto">
                <table className="w-full text-right tabular-nums">
                  <thead className="sticky top-0 bg-surface text-muted">
                    <tr><th className="py-2 text-left font-normal">Ώρα</th>{['Άνοιγμα', 'Υψηλό', 'Χαμηλό', 'Κλείσιμο'].map((h) => <th key={h} className="pl-4 font-normal">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {candles.toReversed().map((c) => (
                      <tr key={c.time} className="border-t border-line">
                        <td className="py-1.5 text-left whitespace-nowrap">{chart.range === 'YEAR' ? formatDate(c.time) : formatDateTime(c.time)}</td>
                        {[c.open, c.high, c.low, c.close].map((v, i) => <td key={i} className="pl-4">{formatPrice(v, digits)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          {candles && (
            <button type="button" onClick={() => downloadCsv(symbol, chart.range, currency, candles)} className="cursor-pointer underline underline-offset-4">Λήψη CSV</button>
          )}
        </div>
      </section>

      <div className="min-w-0 space-y-5">
        <VolatilityPanel key={currency} symbol={symbol} price={price} digits={digits} shown={band !== null} onToggle={setBand} />
        <Converter symbol={symbol} symbols={symbols} tickers={tickers} euro={euro} />
      </div>
      </div>

      <VolatilityCheck key={`check ${currency}`} symbol={symbol} digits={digits} theme={theme} accent={coinAccent(symbol, theme)} />

      <ForecastPanel key={currency} symbol={symbol} price={price} digits={digits} selected={forecast} onSelect={setForecast} />

      <News symbol={symbol} />
    </main>
  )
}
