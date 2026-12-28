import { AreaSeries, CandlestickSeries, createChart, CrosshairMode, LineStyle, TickMarkType } from 'lightweight-charts'
import { useEffect, useRef, useState } from 'react'
import { formatDate, formatDateTime, formatDay, formatMonth, formatPrice, formatTime } from './format.js'

const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

function formatTick(time, type) {
  if (type === TickMarkType.Time || type === TickMarkType.TimeWithSeconds) return formatTime(time)
  return type === TickMarkType.DayOfMonth ? formatDay(time) : formatMonth(time)
}

export default function PriceChart({ candles, type, theme, digits, livePrice, forecast }) {
  const container = useRef(null)
  const chartRef = useRef(null)
  const [hovered, setHovered] = useState(null)
  const step = candles[1].time - candles[0].time
  const daily = step >= 86400

  useEffect(() => {
    const chart = createChart(container.current, {
      autoSize: true,
      layout: { background: { color: 'transparent' }, textColor: cssColor('--muted'), fontFamily: 'system-ui, sans-serif' },
      grid: { vertLines: { visible: false }, horzLines: { color: cssColor('--line') } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderColor: cssColor('--line'), timeVisible: !daily, tickMarkFormatter: formatTick },
      crosshair: { mode: CrosshairMode.Magnet },
      localization: {
        priceFormatter: (p) => formatPrice(p, digits),
        timeFormatter: daily ? formatDate : formatDateTime,
      },
    })
    const priceFormat = { type: 'price', precision: digits, minMove: 10 ** -digits }
    const [up, down, line] = [cssColor('--good'), cssColor('--critical'), cssColor('--series')]
    // Τα ανοδικά κεριά είναι κενά και τα πτωτικά γεμάτα, ώστε να μη διακρίνονται μόνο από το χρώμα
    const series = type === 'candles'
      ? chart.addSeries(CandlestickSeries, {
        upColor: cssColor('--surface'), borderUpColor: up, wickUpColor: up,
        downColor: down, borderDownColor: down, wickDownColor: down, priceFormat,
      })
      : chart.addSeries(AreaSeries, { lineColor: line, lineWidth: 2, topColor: `${line}33`, bottomColor: `${line}00`, priceFormat })
    series.setData(type === 'candles' ? candles : candles.map((c) => ({ time: c.time, value: c.close })))
    chart.timeScale().fitContent()

    const byTime = new Map(candles.map((c) => [c.time, c]))
    chart.subscribeCrosshairMove(({ time }) => setHovered(byTime.get(time) ?? null))
    chartRef.current = { series, last: { ...candles.at(-1) } }
    return () => { chartRef.current = null; setHovered(null); chart.remove() }
  }, [candles, type, theme, digits, daily])

  // Το τελευταίο κερί κινείται με τη ζωντανή τιμή
  useEffect(() => {
    const current = chartRef.current
    if (!current || !livePrice) return
    const start = Math.floor(Date.now() / 1000 / step) * step
    const { last } = current
    current.last = start > last.time
      ? { time: start, open: last.close, high: livePrice, low: livePrice, close: livePrice }
      : { ...last, high: Math.max(last.high, livePrice), low: Math.min(last.low, livePrice), close: livePrice }
    current.series.update(type === 'candles' ? current.last : { time: current.last.time, value: livePrice })
  }, [livePrice, candles, type, theme, step])

  useEffect(() => {
    const series = chartRef.current?.series
    if (!series || !forecast) return undefined
    const line = series.createPriceLine({
      price: forecast.price, title: forecast.label, color: cssColor('--muted'), lineStyle: LineStyle.Dashed, lineWidth: 1,
    })
    return () => { if (chartRef.current?.series === series) series.removePriceLine(line) }
  }, [forecast, candles, type, theme, digits])

  return (
    <div>
      <p className="h-5 text-xs text-muted tabular-nums">
        {hovered && (
          <>
            {daily ? formatDate(hovered.time) : formatDateTime(hovered.time)}
            {[['Άνοιγμα', hovered.open], ['Υψηλό', hovered.high], ['Χαμηλό', hovered.low], ['Κλείσιμο', hovered.close]].map(([label, v]) => (
              <span key={label} className="ml-3 whitespace-nowrap">{label} <span className="font-semibold text-ink">{formatPrice(v, digits)}</span></span>
            ))}
          </>
        )}
      </p>
      <div ref={container} className="h-80 sm:h-96" />
    </div>
  )
}
