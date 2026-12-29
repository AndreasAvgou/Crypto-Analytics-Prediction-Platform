import { createChart, LineSeries, LineStyle } from 'lightweight-charts'
import { useEffect, useRef, useState } from 'react'
import { chartOptions, cssColor } from './chartOptions.js'
import { ticker } from './coins.js'
import { formatChange, formatChangeShort, formatDate, formatDateTime } from './format.js'

const LABEL_WIDTH = 56 // Χώρος για τα ονόματα, ώστε να μη σκεπάζουν το τέλος των γραμμών
const priceFormat = { type: 'custom', minMove: 0.0001, formatter: formatChangeShort }

// lines: [{ symbol, color, base, points }]. Το base αλλάζει μόνο όταν έρχονται νέα κεριά, όχι με τη ζωντανή τιμή.
export default function CompareChart({ lines, view, daily, theme }) {
  const container = useRef(null)
  const chartRef = useRef(null)
  const [hoveredTime, setHoveredTime] = useState(null)

  useEffect(() => {
    const chart = createChart(container.current, chartOptions(daily))
    chart.timeScale().applyOptions({ rightOffsetPixels: LABEL_WIDTH })
    chart.subscribeCrosshairMove(({ time }) => setHoveredTime(time ?? null))
    chartRef.current = { chart, series: new Map(), fitted: null }
    return () => { chartRef.current = null; setHoveredTime(null); chart.remove() }
  }, [daily, theme])

  useEffect(() => {
    const current = chartRef.current
    const { chart, series } = current
    for (const [symbol, entry] of series) {
      if (!lines.some((l) => l.symbol === symbol)) { chart.removeSeries(entry.api); series.delete(symbol) }
    }
    for (const { symbol, color, base, points } of lines) {
      let entry = series.get(symbol)
      if (!entry) {
        // Το όνομα γράφεται δίπλα στο τέλος της γραμμής, ώστε να μη διακρίνεται μόνο από το χρώμα
        const api = chart.addSeries(LineSeries, { color: cssColor(color), lineWidth: 2, title: ticker(symbol), priceLineVisible: false, priceFormat })
        entry = { api, base: null }
        series.set(symbol, entry)
      }
      if (entry.base === base) entry.api.update(points.at(-1))
      else { entry.api.setData(points); entry.base = base }
    }
    // Η γραμμή του 0% μπαίνει μία φορά, πάνω στην πρώτη σειρά που υπάρχει
    const first = series.values().next().value
    if (first && !first.zero) {
      first.zero = first.api.createPriceLine({ price: 0, color: cssColor('--muted'), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false })
    }
    const shown = `${view} ${lines.map((l) => l.symbol)}`
    if (current.fitted !== shown) { chart.timeScale().fitContent(); current.fitted = shown }
  }, [lines, view, daily, theme])

  return (
    <div>
      <p className="min-h-5 text-xs text-muted tabular-nums">
        {hoveredTime !== null && (
          <>
            {daily ? formatDate(hoveredTime) : formatDateTime(hoveredTime)}
            {lines.map(({ symbol, color, points }) => (
              <span key={symbol} className="ml-3 whitespace-nowrap">
                <span aria-hidden="true" className="mr-1.5 inline-block h-0.5 w-3 align-middle" style={{ background: `var(${color})` }} />
                {ticker(symbol)} <span className="font-semibold text-ink">{formatChange(points.find((p) => p.time === hoveredTime)?.value)}</span>
              </span>
            ))}
          </>
        )}
      </p>
      <div ref={container} className="h-80 sm:h-[28rem]" />
    </div>
  )
}
