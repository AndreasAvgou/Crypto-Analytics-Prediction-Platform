import { memo } from 'react'

const H = 28

export default memo(function Sparkline({ candles, width = 72 }) {
  if (!candles?.length) return <svg width={width} height={H} aria-hidden="true" />
  const values = candles.map((c) => c.close)
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const points = values.map((v, i) => `${(i / (values.length - 1 || 1)) * width},${H - 2 - ((v - min) / span) * (H - 4)}`)
  return (
    <svg width={width} height={H} aria-hidden="true">
      <polyline points={points.join(' ')} fill="none" stroke="var(--series)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
})
