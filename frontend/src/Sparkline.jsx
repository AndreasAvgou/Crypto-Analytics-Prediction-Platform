import { memo } from 'react'

// Η γραμμή παίρνει χρώμα ανόδου ή πτώσης. Δίπλα της υπάρχει πάντα και το ποσοστό με βέλος.
export default memo(function Sparkline({ candles, width = 72, height = 28 }) {
  if (!candles?.length) return <span className="skeleton inline-block" style={{ width, height }} aria-hidden="true" />
  const values = candles.map((c) => c.close)
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const points = values.map((v, i) => `${(i / (values.length - 1 || 1)) * width},${height - 2 - ((v - min) / span) * (height - 4)}`)
  const color = values.at(-1) >= candles[0].open ? 'var(--good)' : 'var(--critical)'
  return (
    <svg width={width} height={height} aria-hidden="true">
      <polygon points={`0,${height} ${points.join(' ')} ${width},${height}`} fill={color} opacity="0.12" />
      <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="1.75" strokeLinejoin="round" />
    </svg>
  )
})
