import { createChart, LineSeries, LineType } from 'lightweight-charts'
import { useEffect, useRef, useState } from 'react'
import { BandSeries } from './bandSeries.js'
import { chartOptions, cssColor } from './chartOptions.js'
import { formatDate, formatRounded } from './format.js'

const priceFormat = { type: 'custom', minMove: 0.01, formatter: formatRounded }

// points: { time, invested, low, mid, high } σε δολάρια
export default function DcaChart({ points, theme, accent }) {
  const container = useRef(null)
  const [hoveredTime, setHoveredTime] = useState(null)

  useEffect(() => {
    const chart = createChart(container.current, chartOptions(true))
    const quiet = { priceLineVisible: false, lastValueVisible: false, priceFormat }
    const band = chart.addCustomSeries(new BandSeries(), { ...quiet, color: `${accent}38` })
    const mid = chart.addSeries(LineSeries, { ...quiet, color: accent, lineWidth: 3 })
    const invested = chart.addSeries(LineSeries, { ...quiet, color: cssColor('--ink'), lineWidth: 2, lineType: LineType.WithSteps })
    band.setData(points)
    mid.setData(points.map((p) => ({ time: p.time, value: p.mid })))
    invested.setData(points.map((p) => ({ time: p.time, value: p.invested })))
    chart.timeScale().fitContent()
    chart.subscribeCrosshairMove(({ time }) => setHoveredTime(time ?? null))
    return () => { setHoveredTime(null); chart.remove() }
  }, [points, theme, accent])

  const day = points.find((p) => p.time === hoveredTime) ?? points.at(-1)
  return (
    <div>
      <p className="mb-2 flex min-h-5 flex-wrap gap-x-5 gap-y-1 text-sm text-muted tabular-nums">
        <span>{formatDate(day.time)}</span>
        {[['8 στις 10 φορές', `${formatRounded(day.low)} έως ${formatRounded(day.high)}`, 'h-3 rounded-sm', { background: `${accent}59` }],
          ['Μεσαία περίπτωση', formatRounded(day.mid), 'border-t-2', { borderColor: accent }],
          ['Χρήματα που θα έχεις βάλει', formatRounded(day.invested), 'border-t-2', { borderColor: 'var(--ink)' }]].map(([label, value, shape, style]) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`w-4 shrink-0 ${shape}`} style={style} />
            <span>{label} <span className="font-semibold whitespace-nowrap text-ink">{value}</span></span>
          </span>
        ))}
      </p>
      <div ref={container} className="h-80 sm:h-[26rem]" />
    </div>
  )
}
