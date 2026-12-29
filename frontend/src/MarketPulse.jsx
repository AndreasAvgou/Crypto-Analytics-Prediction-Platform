import { useMemo, useState } from 'react'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinName } from './coins.js'
import { formatChange, formatChangeShort, formatCash } from './format.js'

const MIN_SCALE = 0.02

// Ένα νόμισμα ανά ράβδο, από τη μεγαλύτερη άνοδο ως τη μεγαλύτερη πτώση. Σειρά και ύψος αλλάζουν αραιά,
// γιατί 50 ράβδοι που κινούνται με κάθε τιμή κρατούν τον επεξεργαστή συνεχώς απασχολημένο.
export default function MarketPulse({ symbols, snapshot, tickers }) {
  const [hovered, setHovered] = useState(null)
  const order = useMemo(() => symbols.filter((s) => snapshot[s]).sort((a, b) => snapshot[b].change - snapshot[a].change), [symbols, snapshot])

  // Μια ακραία τιμή θα ισοπέδωνε τις υπόλοιπες. Όσες ξεπερνούν την κλίμακα κόβονται και γράφουν το ποσοστό τους.
  const scale = useMemo(() => {
    const sizes = order.map((s) => Math.abs(snapshot[s].change)).sort((a, b) => b - a)
    return Math.max(MIN_SCALE, (sizes[2] ?? 0) * 1.4)
  }, [order, snapshot])
  const reach = (sign) => Math.min(scale, Math.max(MIN_SCALE / 2, ...order.map((s) => sign * snapshot[s].change)))
  const [up, down] = [reach(1), reach(-1)]
  const zero = (up / (up + down)) * 100

  return (
    <div onPointerLeave={() => setHovered(null)}>
      <p className="flex h-7 items-center gap-3 text-sm text-muted" aria-hidden="true">
        {hovered && tickers[hovered]
          ? <><span className="font-semibold text-ink">{coinName(hovered)}</span><span className="text-ink tabular-nums">{formatCash(tickers[hovered].price)}</span><Change value={tickers[hovered].change} /></>
          : 'Μεταβολή 24ώρου για κάθε νόμισμα'}
      </p>
      <div className="relative my-9 h-52 sm:h-64">
        {!order.length && <div className="skeleton absolute inset-0" />}
        <div className="absolute inset-x-0 h-px bg-fill-strong" style={{ top: `${zero}%` }} />
        {order.map((s, i) => {
          const { change } = snapshot[s]
          const rising = change >= 0
          const height = (Math.min(Math.abs(change), rising ? up : down) / (up + down)) * 100
          return (
            <a key={s} href={`#/${s}`} aria-label={`${coinName(s)} ${formatChange(change)}`}
              onPointerEnter={() => setHovered(s)} onFocus={() => setHovered(s)} onBlur={() => setHovered(null)}
              className={`glide group absolute -inset-y-9 block transition-opacity ${hovered && hovered !== s ? 'opacity-45' : ''}`}
              style={{ left: `${(i / order.length) * 100}%`, width: `${100 / order.length}%` }}>
              <span className="absolute inset-x-0 top-9 bottom-9">
                <span className={`glide absolute inset-x-[18%] rounded-full ${rising ? 'bg-good' : 'bg-critical'}`}
                  style={{ top: `${rising ? zero - height : zero}%`, height: `max(3px, ${height}%)` }}>
                  {Math.abs(change) > scale && <span className="absolute inset-0 hidden items-center justify-center text-xs font-bold text-black tabular-nums [writing-mode:vertical-rl] lg:flex">{formatChangeShort(change)}</span>}
                </span>
                <span className="glide absolute inset-x-0 flex h-0 justify-center" style={{ top: `${rising ? zero - height : zero + height}%` }}>
                  <span className={`absolute hidden transition-transform group-hover:scale-125 lg:block ${rising ? 'bottom-1' : 'top-1'}`}><CoinLogo symbol={s} size={20} /></span>
                </span>
              </span>
            </a>
          )
        })}
      </div>
    </div>
  )
}
