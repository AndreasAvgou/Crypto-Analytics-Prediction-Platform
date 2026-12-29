import { AreaSeries, CandlestickSeries, createChart, HistogramSeries, LineSeries, LineStyle } from 'lightweight-charts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { chartOptions, cssColor } from './chartOptions.js'
import { formatCompact, formatDate, formatDateTime, formatPrice } from './format.js'
import { INDICATORS } from './indicators.js'
import { withPrice } from './ranges.js'

const PRICE_HEIGHT = 24 // Σε rem. Οι ζώνες κάτω από την τιμή προσθέτουν ύψος, δεν τη στριμώχνουν.
const PANE_HEIGHT = { volume: 6, rsi: 8 }
const STEP_NAMES = { 900: '15 λεπτών', 3600: '1 ώρας', 14400: '4 ωρών', 86400: '1 ημέρας' }

const formatIndicator = (id, v, digits) => {
  if (id === 'volume') return `${formatCompact(v)} $`
  return id === 'rsi' ? formatPrice(v, 1) : formatPrice(v, digits)
}

// Κρατά το υψηλό και το χαμηλό που είδαμε ζωντανά, μέχρι να έρθουν νέα κεριά
function useLiveCandles(history, livePrice, step) {
  const held = useRef({})
  return useMemo(() => {
    const rows = withPrice(held.current.history === history ? held.current.rows : history, livePrice, step)
    held.current = { history, rows }
    return rows
  }, [history, livePrice, step])
}

function addIndicator(chart, { id, color, dashed }, digits) {
  const pane = PANE_HEIGHT[id] ? chart.panes().length : 0
  const options = {
    color: cssColor(color), priceLineVisible: false, lastValueVisible: false,
    priceFormat: { type: 'custom', minMove: id === 'rsi' ? 0.1 : 10 ** -digits, formatter: (v) => formatIndicator(id, v, digits) },
  }
  if (id === 'volume') {
    options.color = `${options.color}99`
    options.priceFormat.minMove = 1
  }
  if (id === 'rsi') options.autoscaleInfoProvider = () => ({ priceRange: { minValue: 0, maxValue: 100 } })
  const series = chart.addSeries(id === 'volume' ? HistogramSeries : LineSeries, { lineWidth: 2, lineStyle: dashed ? LineStyle.Dashed : LineStyle.Solid, ...options }, pane)
  if (pane) chart.panes()[pane].setStretchFactor(PANE_HEIGHT[id])
  if (id === 'volume') series.priceScale().applyOptions({ scaleMargins: { top: 0.15, bottom: 0 } })
  if (id === 'rsi') {
    for (const price of [30, 70]) {
      series.createPriceLine({ price, color: cssColor('--muted'), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelColor: cssColor('--line'), axisLabelTextColor: cssColor('--ink') })
    }
  }
  return series
}

// history: όλα τα κεριά, μαζί με όσα χρειάζονται μόνο για τους δείκτες. from: το πρώτο που φαίνεται.
export default function PriceChart({ history, from, view, indicators, type, theme, digits, livePrice, forecast, band, accent }) {
  const container = useRef(null)
  const chartRef = useRef(null)
  const zoom = useRef({})
  const [hoveredTime, setHoveredTime] = useState(null)
  const step = history.length > 1 ? history[1].time - history[0].time : 86400
  const daily = step >= 86400

  const rows = useLiveCandles(history, livePrice, step)
  const active = useMemo(() => INDICATORS.filter((i) => indicators.includes(i.id)), [indicators])
  const values = useMemo(() => Object.fromEntries(active.map((i) => [i.id, i.values(rows)])), [active, rows])

  useEffect(() => {
    const chart = createChart(container.current, chartOptions(daily))
    chart.panes()[0].setStretchFactor(PRICE_HEIGHT)
    const priceFormat = { type: 'custom', minMove: 10 ** -digits, formatter: (p) => formatPrice(p, digits) }
    const [up, down] = [cssColor('--good'), cssColor('--critical')]
    // Τα ανοδικά κεριά είναι κενά και τα πτωτικά γεμάτα, ώστε να μη διακρίνονται μόνο από το χρώμα
    const price = type === 'candles'
      ? chart.addSeries(CandlestickSeries, {
        upColor: cssColor('--surface'), borderUpColor: up, wickUpColor: up,
        downColor: down, borderDownColor: down, wickDownColor: down, priceFormat,
      })
      : chart.addSeries(AreaSeries, { lineColor: accent, lineWidth: 3, topColor: `${accent}59`, bottomColor: `${accent}00`, priceFormat })
    const lines = active.map((i) => [i.id, addIndicator(chart, i, digits)])

    chart.subscribeCrosshairMove(({ time }) => setHoveredTime(time ?? null))
    chartRef.current = { chart, price, lines, drawn: null }
    return () => {
      zoom.current.range = chart.timeScale().getVisibleLogicalRange()
      chartRef.current = null
      setHoveredTime(null)
      chart.remove()
    }
  }, [active, type, theme, digits, daily, accent])

  // Νέα κεριά ξαναζωγραφίζουν τα πάντα. Η ζωντανή τιμή αλλάζει μόνο το τελευταίο σημείο.
  useEffect(() => {
    const current = chartRef.current
    const first = rows.findIndex((r) => r.time >= from)
    const pricePoint = (r) => (type === 'candles' ? r : { time: r.time, value: r.close })
    if (current.drawn === history) {
      const last = rows.at(-1)
      current.price.update(pricePoint(last))
      for (const [id, series] of current.lines) {
        if (values[id].at(-1) !== null) series.update({ time: last.time, value: values[id].at(-1) })
      }
      return
    }
    const isNew = current.drawn === null
    current.price.setData(rows.slice(first).map(pricePoint))
    for (const [id, series] of current.lines) {
      series.setData(rows.map((r, i) => ({ time: r.time, value: values[id][i] })).slice(first).filter((p) => p.value !== null))
    }
    current.drawn = history
    // Το ζουμ μένει όταν αλλάζει δείκτης, θέμα ή τύπος, και μηδενίζεται όταν αλλάζει το διάστημα
    if (zoom.current.view !== view) current.chart.timeScale().fitContent()
    else if (isNew && zoom.current.range) current.chart.timeScale().setVisibleLogicalRange(zoom.current.range)
    zoom.current.view = view
  }, [history, rows, values, from, view, type, theme, digits, daily, accent])

  useEffect(() => {
    const series = chartRef.current?.price
    if (!series || !forecast) return undefined
    const line = series.createPriceLine({
      price: forecast.price, title: forecast.label, color: cssColor('--muted'), lineStyle: LineStyle.Dashed, lineWidth: 1,
    })
    return () => { if (chartRef.current?.price === series) series.removePriceLine(line) }
  }, [forecast, active, type, theme, digits, daily, accent])

  // Τα όρια μπορεί να είναι έξω από τις τιμές του διαστήματος, οπότε μεγαλώνει και η κλίμακα για να φαίνονται
  useEffect(() => {
    const series = chartRef.current?.price
    if (!series || !band) return undefined
    const lines = [[band.high, 'Πάνω όριο'], [band.low, 'Κάτω όριο']].map(([price, title]) => series.createPriceLine({
      price, title, color: accent, lineStyle: LineStyle.LargeDashed, lineWidth: 2,
    }))
    series.applyOptions({
      autoscaleInfoProvider: (original) => {
        const info = original()
        if (!info?.priceRange) return info
        const { minValue, maxValue } = info.priceRange
        return { ...info, priceRange: { minValue: Math.min(minValue, band.low), maxValue: Math.max(maxValue, band.high) } }
      },
    })
    return () => {
      if (chartRef.current?.price !== series) return
      lines.forEach((l) => series.removePriceLine(l))
      series.applyOptions({ autoscaleInfoProvider: (original) => original() })
    }
  }, [band, active, type, theme, digits, daily, accent])

  const hoveredIndex = hoveredTime === null ? -1 : rows.findIndex((r) => r.time === hoveredTime)
  const hovered = rows[hoveredIndex]
  const extra = active.reduce((sum, { id }) => sum + (PANE_HEIGHT[id] ?? 0), 0)

  return (
    <div>
      <p className="min-h-5 text-xs text-muted tabular-nums">
        {hovered && (
          <>
            {daily ? formatDate(hovered.time) : formatDateTime(hovered.time)}
            {[['Άνοιγμα', hovered.open], ['Υψηλό', hovered.high], ['Χαμηλό', hovered.low], ['Κλείσιμο', hovered.close]].map(([label, v]) => (
              <span key={label} className="ml-3 whitespace-nowrap">{label} <span className="font-semibold text-ink">{formatPrice(v, digits)}</span></span>
            ))}
          </>
        )}
      </p>
      {active.length > 0 && (
        <p className="mb-1 flex min-h-5 flex-wrap gap-x-4 text-xs text-muted tabular-nums">
          {active.map(({ id, label, color, dashed }) => (
            <span key={id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span aria-hidden="true" className="w-4 border-t-2" style={{ borderColor: `var(${color})`, borderStyle: dashed ? 'dashed' : 'solid' }} />
              {label} <span className="font-semibold text-ink">{formatIndicator(id, values[id].at(hoveredIndex) ?? undefined, digits)}</span>
            </span>
          ))}
          <span>Κεριά {STEP_NAMES[step]}</span>
        </p>
      )}
      <div ref={container} className="h-[calc(20rem+var(--extra))] sm:h-[calc(24rem+var(--extra))]" style={{ '--extra': `${extra}rem` }} />
    </div>
  )
}
