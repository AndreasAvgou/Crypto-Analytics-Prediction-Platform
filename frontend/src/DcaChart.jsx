import { AreaSeries, createChart, LineSeries, LineStyle, LineType } from 'lightweight-charts'
import { useEffect, useRef, useState } from 'react'
import { chartOptions, cssColor } from './chartOptions.js'
import { formatDate, formatUsd } from './format.js'

const priceFormat = { type: 'custom', minMove: 0.01, formatter: (v) => formatUsd(v, 0) }

export default function DcaChart({ result, price, theme, accent }) {
  const container = useRef(null)
  const chartRef = useRef(null)
  const [hoveredTime, setHoveredTime] = useState(null)

  useEffect(() => {
    const chart = createChart(container.current, chartOptions(true))
    const quiet = { priceLineVisible: false, lastValueVisible: false, priceFormat }
    const value = chart.addSeries(AreaSeries, { ...quiet, lineColor: accent, lineWidth: 3, topColor: `${accent}59`, bottomColor: `${accent}00`, lastValueVisible: true })
    const lump = chart.addSeries(LineSeries, { ...quiet, color: cssColor('--muted'), lineWidth: 2, lineStyle: LineStyle.Dashed })
    const invested = chart.addSeries(LineSeries, { ...quiet, color: cssColor('--ink'), lineWidth: 2, lineType: LineType.WithSteps })
    value.setData(result.days.map((d) => ({ time: d.time, value: d.value })))
    lump.setData(result.days.map((d) => ({ time: d.time, value: result.lumpCoins * d.close })))
    invested.setData(result.days.map((d) => ({ time: d.time, value: d.invested })))
    chart.timeScale().fitContent()
    chart.subscribeCrosshairMove(({ time }) => setHoveredTime(time ?? null))
    chartRef.current = { value, lump }
    return () => { chartRef.current = null; setHoveredTime(null); chart.remove() }
  }, [result, theme, accent])

  // Η σημερινή μέρα ακολουθεί τη ζωντανή τιμή
  const last = result.days.at(-1)
  useEffect(() => {
    if (!price) return
    chartRef.current.value.update({ time: last.time, value: result.coins * price })
    chartRef.current.lump.update({ time: last.time, value: result.lumpCoins * price })
  }, [result, price, theme, accent])

  const day = result.days.find((d) => d.time === hoveredTime) ?? { ...last, close: price ?? last.close }
  return (
    <div>
      <p className="mb-2 flex min-h-5 flex-wrap gap-x-5 gap-y-1 text-sm text-muted tabular-nums">
        <span>{formatDate(day.time)}</span>
        {[['Αξία με DCA', day.coins * day.close, accent, 'solid'], ['Χρήματα που έβαλες', day.invested, 'var(--ink)', 'solid'], ['Όλα μαζί στην αρχή', result.lumpCoins * day.close, 'var(--muted)', 'dashed']].map(([label, value, color, style]) => (
          <span key={label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span aria-hidden="true" className="w-4 border-t-2" style={{ borderColor: color, borderStyle: style }} />
            {label} <span className="font-semibold text-ink">{formatUsd(value, 0)}</span>
          </span>
        ))}
      </p>
      <div ref={container} className="h-80 sm:h-[26rem]" />
    </div>
  )
}
