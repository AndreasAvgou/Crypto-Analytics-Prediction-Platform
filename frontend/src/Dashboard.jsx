import { useEffect, useState } from 'react'
import { fetchCandles } from './api.js'
import Change from './Change.jsx'
import { coinName, ticker } from './coins.js'
import ForecastPanel from './ForecastPanel.jsx'
import { digitsFor, formatCompact, formatDate, formatDateTime, formatPrice, formatUsd } from './format.js'
import PriceChart from './PriceChart.jsx'

const RANGES = [['DAY', '1Η', '1 ημέρα'], ['WEEK', '7Η', '7 ημέρες'], ['MONTH', '30Η', '30 ημέρες'], ['YEAR', '1Ε', '1 έτος']]
const TYPES = [['line', 'Γραμμή'], ['candles', 'Κεριά']]

// Κατεβάζει τα κεριά που δείχνει το γράφημα, χωρίς να αποθηκεύεται κάτι στην εφαρμογή
function downloadCsv(symbol, range, candles) {
  const rows = candles.map((c) => [new Date(c.time * 1000).toISOString(), c.open, c.high, c.low, c.close, c.volume].join(','))
  const url = URL.createObjectURL(new Blob([['Time,Open,High,Low,Close,Volume', ...rows].join('\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: `${symbol}_${range}.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md border border-line p-0.5">
      {options.map(([id, text, title]) => (
        <button key={id} type="button" title={title} aria-pressed={id === value} onClick={() => onChange(id)}
          className={`h-8 cursor-pointer rounded px-3 text-sm transition-colors ${id === value ? 'bg-ink text-surface' : 'text-muted hover:text-ink'}`}>
          {text}
        </button>
      ))}
    </div>
  )
}

function DayRange({ live, digits }) {
  const position = live && live.high > live.low ? ((live.price - live.low) / (live.high - live.low)) * 100 : 50
  return (
    <div>
      <div className="flex justify-between text-sm text-muted"><span>Χαμηλό 24ώρου</span><span>Υψηλό 24ώρου</span></div>
      <div className="relative my-2 h-1.5 rounded-full bg-line">
        <div className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-series transition-[left] duration-500"
          style={{ left: `${Math.min(100, Math.max(0, position))}%` }} />
      </div>
      <div className="flex justify-between text-sm font-semibold tabular-nums">
        <span>{formatUsd(live?.low, digits)}</span><span>{formatUsd(live?.high, digits)}</span>
      </div>
    </div>
  )
}

export default function Dashboard({ symbol, live, theme }) {
  const [range, setRange] = useState('DAY')
  const [type, setType] = useState('line')
  const [chart, setChart] = useState({ candles: null, loading: true, failed: false })
  const [attempt, setAttempt] = useState(0)
  const [forecast, setForecast] = useState(null)

  useEffect(() => {
    let stopped = false
    setChart((c) => ({ ...c, loading: true, failed: false }))
    fetchCandles(symbol, range)
      .then((candles) => { if (!stopped) setChart({ candles, range, loading: false, failed: false }) })
      .catch(() => { if (!stopped) setChart((c) => ({ ...c, loading: false, failed: true })) })
    return () => { stopped = true }
  }, [symbol, range, attempt])

  const { candles, loading, failed } = chart
  const price = live?.price ?? candles?.at(-1).close
  const digits = digitsFor(price ?? 1)
  const direction = live?.previous && live.price !== live.previous ? (live.price > live.previous ? 'flash-up' : 'flash-down') : ''
  const first = candles?.[0].open

  return (
    <main className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-muted">{coinName(symbol)} <span className="text-sm">{ticker(symbol)} / USDT</span></h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-4">
            <span key={price} className={`-mx-1 rounded px-1 text-4xl font-semibold tabular-nums sm:text-5xl ${direction}`}>{formatUsd(price, digits)}</span>
            <span><Change value={live?.change} /> <span className="text-sm text-muted">24 ώρες</span></span>
          </p>
        </div>
        <p className="text-sm text-muted">Όγκος 24ώρου <span className="font-semibold text-ink">{formatCompact(live?.volume)} $</span></p>
      </div>

      <section className="rounded-lg border border-line bg-surface p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Segmented label="Διάστημα" options={RANGES} value={range} onChange={setRange} />
          <Segmented label="Τύπος γραφήματος" options={TYPES} value={type} onChange={setType} />
          {candles && <span className="ml-auto text-sm"><Change value={price / first - 1} /> <span className="text-muted">στο διάστημα</span></span>}
        </div>
        {failed ? (
          <div className="flex h-96 flex-col items-center justify-center gap-3 text-sm">
            <p>Δεν φορτώθηκε το ιστορικό τιμών.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-9 cursor-pointer rounded-md border border-line px-3">Δοκίμασε ξανά</button>
          </div>
        ) : candles ? (
          <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <PriceChart candles={candles} type={type} theme={theme} digits={digits} livePrice={loading ? null : live?.price} forecast={forecast} />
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

      <section className="rounded-lg border border-line bg-surface p-4 sm:p-5"><DayRange live={live} digits={digits} /></section>

      <ForecastPanel symbol={symbol} price={price} digits={digits} selected={forecast} onSelect={setForecast} />
    </main>
  )
}
