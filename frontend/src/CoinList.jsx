import { useEffect, useRef, useState } from 'react'
import { fetchCandles } from './api.js'
import Change from './Change.jsx'
import { coinName, ticker } from './coins.js'
import { formatUsd } from './format.js'

const REFRESH_MS = 5 * 60 * 1000
const W = 72
const H = 28

function Sparkline({ values }) {
  if (!values?.length) return <svg width={W} height={H} aria-hidden="true" />
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const points = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 2 - ((v - min) / span) * (H - 4)}`)
  return (
    <svg width={W} height={H} aria-hidden="true">
      <polyline points={points.join(' ')} fill="none" stroke="var(--series)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

export default function CoinList({ symbols, tickers, selected, onSelect }) {
  const [sparks, setSparks] = useState({})
  const activeButton = useRef(null)

  // Στο κινητό η λίστα κυλάει οριζόντια
  useEffect(() => { activeButton.current?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [selected])

  useEffect(() => {
    let stopped = false
    const load = () => symbols.forEach((s) => fetchCandles(s, 'DAY')
      .then((candles) => { if (!stopped) setSparks((all) => ({ ...all, [s]: candles.map((c) => c.close) })) })
      .catch(() => {}))
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [symbols])

  return (
    <nav aria-label="Κρυπτονομίσματα" className="flex gap-2 overflow-x-auto p-1 lg:flex-col lg:overflow-visible">
      {symbols.map((s) => {
        const live = tickers[s]
        const active = s === selected
        return (
          <button key={s} ref={active ? activeButton : null} type="button" aria-pressed={active} onClick={() => onSelect(s)}
            className={`grid w-56 shrink-0 cursor-pointer grid-cols-[1fr_auto] items-center gap-x-3 rounded-lg border px-3 py-2.5 text-left transition-colors lg:w-full ${active ? 'border-series bg-surface' : 'border-transparent hover:bg-surface'}`}>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{coinName(s)}</span>
              <span className="block text-xs text-muted">{ticker(s)}</span>
            </span>
            <Sparkline values={sparks[s]} />
            <span className="mt-1 text-sm tabular-nums">{formatUsd(live?.price)}</span>
            <span className="mt-1 text-right text-xs"><Change value={live?.change} /></span>
          </button>
        )
      })}
    </nav>
  )
}
