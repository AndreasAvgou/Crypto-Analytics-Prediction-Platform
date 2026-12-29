import { useEffect, useMemo, useRef, useState } from 'react'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinName, ticker } from './coins.js'
import { formatChange, formatChangeShort, formatCompact, formatUsd } from './format.js'
import { squarify } from './treemap.js'

const FULL_COLOR = 0.04 // Από ±4% και πάνω το χρώμα είναι το πιο έντονο
const GAP = 4
const TOOLTIP_W = 208

function tileColor(change) {
  if (!Number.isFinite(change)) return 'var(--flat)'
  const strength = Math.min(1, Math.abs(change) / FULL_COLOR) * 100
  return `color-mix(in oklab, var(${change >= 0 ? '--up' : '--down'}) ${strength.toFixed(0)}%, var(--flat))`
}

function Tile({ tile, live, onHover, onLeave }) {
  const w = tile.w - GAP
  const h = tile.h - GAP
  const name = ticker(tile.symbol)
  const size = Math.max(10, Math.min(30, h / 3, (w - 12) / (name.length * 0.8)))
  const small = Math.max(10, Math.min(16, size * 0.7))
  const arrow = live?.change > 0 ? '▲' : live?.change < 0 ? '▼' : ''
  const change = formatChangeShort(live?.change)
  const logo = Math.min(56, w * 0.36, h * 0.34)
  const showLogo = logo >= 24 && h >= logo + size * 1.2 + small * 1.3 + 20
  const showName = h >= 14 && w >= name.length * 7
  const showChange = h >= size * 1.2 + small * 1.3 && w >= (change.length + 2) * small * 0.56
  return (
    <a href={`#/${tile.symbol}`} aria-label={`${coinName(tile.symbol)}, ${formatChange(live?.change)} σε 24 ώρες, όγκος ${formatCompact(live?.volume)} $`}
      onPointerMove={(e) => onHover(tile, e)} onPointerLeave={onLeave} onFocus={() => onHover(tile)} onBlur={onLeave}
      className="absolute flex flex-col items-center justify-center overflow-hidden glide rounded-xl leading-tight whitespace-nowrap shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] hover:z-10 hover:outline-2 hover:outline-ink focus-visible:z-10"
      style={{ left: tile.x, top: tile.y, width: w, height: h, backgroundColor: tileColor(live?.change) }}>
      {showLogo && <CoinLogo symbol={tile.symbol} size={logo} className="mb-1.5 shadow-[0_0_0_1px_rgb(128_128_128/0.35)]" />}
      {showName && <span className="font-bold" style={{ fontSize: size }}>{name}</span>}
      {showChange
        ? <span className="tabular-nums" style={{ fontSize: small }}><span className="text-[0.75em]">{arrow}</span> {change}</span>
        : h >= (showName ? 24 : 10) && <span className="text-[8px]">{arrow}</span>}
    </a>
  )
}

function Tooltip({ hover, live, width }) {
  const left = hover.x + 14 + TOOLTIP_W > width ? Math.max(0, hover.x - TOOLTIP_W - 14) : hover.x + 14
  return (
    <div className="pointer-events-none absolute z-20 rounded-2xl bg-surface p-4 text-sm shadow-xl ring-1 ring-line"
      style={{ left, top: hover.y + 14, width: TOOLTIP_W }}>
      <p className="font-semibold">{coinName(hover.symbol)}</p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 [&>dd]:text-right [&>dd]:tabular-nums [&>dt]:text-muted">
        <dt>Τιμή</dt><dd>{formatUsd(live?.price)}</dd>
        <dt>24 ώρες</dt><dd><Change value={live?.change} /></dd>
        <dt>Όγκος</dt><dd>{formatCompact(live?.volume)} $</dd>
      </dl>
    </div>
  )
}

// sizes: τιμές που αλλάζουν αραιά, ώστε τα πλακίδια να μη μετακινούνται συνέχεια. Τα χρώματα είναι ζωντανά.
export default function HeatMap({ symbols, sizes, tickers }) {
  const box = useRef(null)
  const [bounds, setBounds] = useState({ width: 0, height: 0 })
  const [hover, setHover] = useState(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBounds({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  // Το BTC έχει χιλιάδες φορές τον όγκο των μικρών, οπότε η τετραγωνική ρίζα τα κρατά ευανάγνωστα
  const tiles = useMemo(() => squarify(
    symbols.filter((s) => sizes[s]?.volume > 0)
      .map((s) => ({ symbol: s, value: Math.sqrt(sizes[s].volume) }))
      .sort((a, b) => b.value - a.value),
    bounds.width, bounds.height,
  ), [symbols, sizes, bounds])

  function showTooltip(tile, event) {
    const rect = box.current.getBoundingClientRect()
    setHover(event
      ? { symbol: tile.symbol, x: event.clientX - rect.left, y: event.clientY - rect.top }
      : { symbol: tile.symbol, x: tile.x + tile.w / 2, y: tile.y + tile.h / 2 })
  }

  return (
    <section className="panel p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="text-2xl font-bold">Χάρτης αγοράς</h2>
          <p className="text-sm text-muted">Μεγαλύτερο πλακίδιο σημαίνει μεγαλύτερος όγκος 24ώρου, αλλά όχι σε ακριβή αναλογία.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted tabular-nums">
          <span>▼ −4%</span>
          <span aria-hidden="true" className="h-2.5 w-32 rounded-full" style={{ background: 'linear-gradient(to right in oklab, var(--down), var(--flat), var(--up))' }} />
          <span>▲ +4%</span>
        </div>
      </div>
      <div ref={box} className="relative h-[44rem] sm:h-[36rem]">
        {tiles.length
          ? tiles.map((t) => <Tile key={t.symbol} tile={t} live={tickers[t.symbol]} onHover={showTooltip} onLeave={() => setHover(null)} />)
          : <p className="flex h-full items-center justify-center text-sm text-muted">Φόρτωση…</p>}
        {hover && <Tooltip hover={hover} live={tickers[hover.symbol]} width={bounds.width} />}
      </div>
    </section>
  )
}
