import { useEffect, useMemo, useState } from 'react'
import { fetchCandles } from './api.js'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinBand, coinName, ticker } from './coins.js'
import ForecastPanel from './ForecastPanel.jsx'
import { digitsFor, formatCompact, formatDate, formatDateTime, formatPrice, formatUsd } from './format.js'
import { INDICATORS, WARMUP } from './indicators.js'
import PriceChart from './PriceChart.jsx'
import { inRange, RANGES } from './ranges.js'
import Segmented from './Segmented.jsx'
import VolatilityPanel from './VolatilityPanel.jsx'

const REFRESH_MS = 60 * 1000
const TYPES = [['line', 'Γραμμή'], ['candles', 'Κεριά']]

// Κατεβάζει τα κεριά που δείχνει το γράφημα, χωρίς να αποθηκεύεται κάτι στην εφαρμογή
function downloadCsv(symbol, range, candles) {
  const rows = candles.map((c) => [new Date(c.time * 1000).toISOString(), c.open, c.high, c.low, c.close, c.volume].join(','))
  const url = URL.createObjectURL(new Blob([['Time,Open,High,Low,Close,Volume', ...rows].join('\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: `${symbol}_${range}.csv` }).click()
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
    <div className="w-full max-w-md text-sm tabular-nums">
      <div className="relative h-2 rounded-full bg-current/25">
        <div className="absolute top-1/2 h-5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current transition-[left] duration-500"
          style={{ left: `${Math.min(100, Math.max(0, position))}%` }} />
      </div>
      <div className="mt-2.5 flex justify-between gap-4">
        <span>Χαμηλό <span className="font-bold">{formatUsd(live?.low, digits)}</span></span>
        <span>Υψηλό <span className="font-bold">{formatUsd(live?.high, digits)}</span></span>
      </div>
    </div>
  )
}

export default function Dashboard({ symbol, live, theme }) {
  const [range, setRange] = useState('DAY')
  const [type, setType] = useState('line')
  const [indicators, setIndicators] = useState(savedIndicators)
  const [chart, setChart] = useState({ history: null, loading: true, failed: false })
  const [attempt, setAttempt] = useState(0)
  const [forecast, setForecast] = useState(null)
  const [band, setBand] = useState(null) // Όρια διακύμανσης, όταν φαίνονται στο γράφημα

  useEffect(() => {
    let stopped = false
    setChart((c) => ({ ...c, loading: true, failed: false }))
    const load = () => fetchCandles(symbol, range, WARMUP)
      .then((history) => { if (!stopped) setChart({ history, range, loading: false, failed: false }) })
    load().catch(() => { if (!stopped) setChart((c) => ({ ...c, loading: false, failed: true })) })
    // Ο όγκος και τα νέα κεριά δεν έρχονται με τη ζωντανή τιμή. Αν αποτύχει μια ανανέωση, μένουν τα προηγούμενα.
    const timer = setInterval(() => load().catch(() => {}), REFRESH_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [symbol, range, attempt])

  const { history, loading, failed } = chart
  const candles = useMemo(() => history && inRange(history, chart.range), [history, chart.range])
  const price = live?.price ?? candles?.at(-1).close
  const digits = digitsFor(price ?? 1)
  const direction = live?.previous && live.price !== live.previous ? (live.price > live.previous ? 'flash-up' : 'flash-down') : ''
  const first = candles?.[0].open

  function toggleIndicator(id) {
    const next = indicators.includes(id) ? indicators.filter((i) => i !== id) : [...indicators, id]
    localStorage.setItem('indicators', JSON.stringify(next))
    setIndicators(next)
  }

  return (
    <main className="min-w-0 space-y-5">
      <section className="band rounded-3xl p-5 sm:p-7" style={coinBand(symbol, theme)}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-3">
            <CoinLogo symbol={symbol} size={44} className="ring-2 ring-current/30" />
            <span className="min-w-0"><span className="block truncate text-xl leading-tight font-bold">{coinName(symbol)}</span> <span className="text-sm">{ticker(symbol)} / USDT</span></span>
          </h2>
          <a href={`#/compare/${symbol},${symbol === 'BTCUSDT' ? 'ETHUSDT' : 'BTCUSDT'}`}
            className="inline-flex h-10 shrink-0 items-center rounded-xl bg-(--chip) px-4 text-sm font-medium hover:underline">Σύγκριση</a>
        </div>
        <p className="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <span key={price} className={`-mx-2 rounded-xl px-2 text-5xl leading-none font-bold tracking-[-0.03em] tabular-nums sm:text-7xl ${direction}`}>{formatUsd(price, digits)}</span>
          <span className="text-2xl font-bold"><Change value={live?.change} plain /> <span className="text-sm font-normal">24 ώρες</span></span>
        </p>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <DayRange live={live} digits={digits} />
          <p className="text-sm">Όγκος 24ώρου <span className="block text-2xl font-bold tabular-nums">{formatCompact(live?.volume)} $</span></p>
        </div>
      </section>

      <section className="rounded-3xl bg-surface p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Segmented label="Διάστημα" options={RANGES} value={range} onChange={setRange} />
          <Segmented label="Τύπος γραφήματος" options={TYPES} value={type} onChange={setType} />
          <div role="group" aria-label="Δείκτες" className="flex flex-wrap gap-1">
            {INDICATORS.map(({ id, label, title }) => (
              <button key={id} type="button" title={title} aria-pressed={indicators.includes(id)} onClick={() => toggleIndicator(id)}
                className={`h-10 cursor-pointer rounded-xl border-2 px-3 text-sm transition-colors ${indicators.includes(id) ? 'border-ink text-ink' : 'border-transparent bg-page text-muted hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
          {candles && <span className="ml-auto text-sm"><Change value={price / first - 1} /> <span className="text-muted">στο διάστημα</span></span>}
        </div>
        {failed ? (
          <div className="flex h-96 flex-col items-center justify-center gap-3 text-sm">
            <p>Δεν φορτώθηκε το ιστορικό τιμών.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl bg-page px-4 hover:bg-line">Δοκίμασε ξανά</button>
          </div>
        ) : candles ? (
          <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <PriceChart history={history} from={candles[0].time} view={chart.range} indicators={indicators} type={type} theme={theme} digits={digits} livePrice={loading ? null : live?.price} forecast={forecast} band={band} />
          </div>
        ) : <p className="flex h-96 items-center justify-center text-sm text-muted">Φόρτωση…</p>}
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
            <button type="button" onClick={() => downloadCsv(symbol, chart.range, candles)} className="cursor-pointer underline underline-offset-4">Λήψη CSV</button>
          )}
        </div>
      </section>

      <VolatilityPanel symbol={symbol} price={price} digits={digits} shown={band !== null} onToggle={setBand} />

      <ForecastPanel symbol={symbol} price={price} digits={digits} selected={forecast} onSelect={setForecast} />
    </main>
  )
}
