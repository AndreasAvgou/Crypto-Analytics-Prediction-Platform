import { createChart, LineSeries, LineStyle } from 'lightweight-charts'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { fetchSentiment } from './api.js'
import { chartOptions, cssColor } from './chartOptions.js'
import { coinAccent } from './coins.js'
import { digitsFor, formatCash, formatDate, formatPrice } from './format.js'
import { useCandles } from './useCandles.js'

const BTC = ['BTCUSDT']
const REFRESH_MS = 60 * 60 * 1000
const LABELS = { 'Extreme Fear': 'Ακραίος φόβος', Fear: 'Φόβος', Neutral: 'Ουδέτερο', Greed: 'Απληστία', 'Extreme Greed': 'Ακραία απληστία' }
const label = (day) => LABELS[day.label] ?? day.label
const EXTREMES = [25, 75]
const PAST = [['Χθες', 1], ['Πριν 7 ημέρες', 7], ['Πριν 30 ημέρες', 30]]
const DAY_SECONDS = 86400

// Δύο ζώνες με κοινό χρόνο: πάνω η τιμή του Bitcoin, κάτω ο δείκτης
function Chart({ days, candles, theme }) {
  const container = useRef(null)
  const [hoveredTime, setHoveredTime] = useState(null)
  const btcColor = coinAccent('BTCUSDT', theme)
  const digits = digitsFor(candles?.at(-1).open ?? 1)
  // Ο δείκτης βγαίνει στην αρχή της ημέρας (UTC), άρα ταιριάζει με το άνοιγμα και όχι με το κλείσιμο
  const prices = useMemo(() => new Map(candles?.map((c) => [c.time, c.open])), [candles])

  useEffect(() => {
    const chart = createChart(container.current, chartOptions(true))
    const quiet = { priceLineVisible: false, lastValueVisible: false, lineWidth: 2 }
    const price = chart.addSeries(LineSeries, { ...quiet, color: btcColor, priceFormat: { type: 'custom', minMove: 0.01, formatter: (v) => formatPrice(v, 0) } }, 0)
    const index = chart.addSeries(LineSeries, {
      ...quiet, color: cssColor('--ink'), priceFormat: { type: 'custom', minMove: 1, formatter: (v) => ([0, ...EXTREMES, 100].includes(Math.round(v)) ? String(Math.round(v)) : '') },
      autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }),
    }, 1)
    for (const value of EXTREMES) {
      index.createPriceLine({ price: value, color: cssColor('--muted'), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelColor: cssColor('--line'), axisLabelTextColor: cssColor('--ink') })
    }
    index.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.08 } })
    chart.panes()[0].setStretchFactor(3)
    chart.panes()[1].setStretchFactor(2)
    price.setData(days.filter((d) => prices.has(d.time)).map((d) => ({ time: d.time, value: prices.get(d.time) })))
    index.setData(days.map((d) => ({ time: d.time, value: d.value })))
    chart.timeScale().fitContent()
    chart.subscribeCrosshairMove(({ time }) => setHoveredTime(time ?? null))
    return () => { setHoveredTime(null); chart.remove() }
  }, [days, prices, theme, btcColor])

  const day = days.find((d) => d.time === hoveredTime) ?? days.at(-1)
  return (
    <div className="min-w-0">
      <p className="mb-2 flex min-h-5 flex-wrap gap-x-5 gap-y-1 text-sm text-muted tabular-nums">
        <span>{formatDate(day.time)}</span>
        {[['Bitcoin', formatCash(prices.get(day.time), digits), btcColor], ['Δείκτης', `${day.value}, ${label(day).toLowerCase()}`, 'var(--ink)']].map(([name, value, color]) => (
          <span key={name} className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="w-4 border-t-2" style={{ borderColor: color }} />{name} <span className="font-semibold text-ink">{value}</span></span>
        ))}
      </p>
      <div ref={container} className="h-80" />
    </div>
  )
}

function Sentiment({ theme }) {
  const [days, setDays] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const candles = useCandles(BTC, 'YEAR').BTCUSDT

  useEffect(() => {
    let stopped = false
    setFailed(false)
    const load = () => fetchSentiment()
      .then((rows) => { if (!stopped) { setDays(rows); setFailed(false) } })
      .catch(() => { if (!stopped) setFailed(true) })
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [attempt])

  const today = days?.at(-1)
  const past = today ? PAST.map(([name, back]) => [name, days.find((d) => d.time === today.time - back * DAY_SECONDS)]).filter(([, d]) => d) : []

  return (
    <section className="panel p-4 sm:p-5">
      <h2 className="text-xl font-bold">Κλίμα αγοράς</h2>
      {!days && failed ? (
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
          <p>Ο δείκτης δεν φορτώθηκε. Δοκίμασε ξανά σε ένα λεπτό.</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl bg-fill px-4 hover:bg-fill-strong">Δοκίμασε ξανά</button>
        </div>
      ) : !days ? <div className="skeleton mt-4 h-96"><span className="sr-only">Φόρτωση…</span></div> : (
        <div className="mt-3 grid gap-x-10 gap-y-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
          <div>
            <p className="flex items-baseline gap-3"><span className="text-6xl font-semibold tracking-[-0.04em] tabular-nums">{today.value}</span><span className="text-xl font-semibold">{label(today)}</span></p>
            <div aria-hidden="true" className="relative mt-5 h-2 rounded-full" style={{ background: 'linear-gradient(90deg, var(--critical), var(--flat) 50%, var(--good))' }}>
              <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-surface" style={{ left: `${today.value}%` }} />
            </div>
            <p className="mt-3 flex justify-between text-sm text-muted"><span>0 φόβος</span><span>100 απληστία</span></p>
            <dl className="mt-4 space-y-2 text-sm">
              {past.map(([name, d]) => (
                <div key={name} className="flex justify-between gap-4 border-t border-line pt-2"><dt className="text-muted">{name}</dt><dd><span className="font-semibold tabular-nums">{d.value}</span> {label(d).toLowerCase()}</dd></div>
              ))}
            </dl>
            <p className="mt-4 text-sm">Πηγή: <a href="https://alternative.me/crypto/fear-and-greed-index/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Alternative.me</a></p>
            <p className="mt-2 text-sm text-pretty text-muted">Αφορά μόνο το Bitcoin και βγαίνει μία φορά την ημέρα. Βασίζεται κυρίως σε όσα έχουν ήδη συμβεί, οπότε δεν είναι πρόβλεψη.</p>
          </div>
          <Chart days={days} candles={candles} theme={theme} />
        </div>
      )}
    </section>
  )
}

export default memo(Sentiment)
