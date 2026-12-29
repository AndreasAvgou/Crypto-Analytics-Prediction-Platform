import { useMemo, useRef, useState } from 'react'
import Change from './Change.jsx'
import { coinName, ticker } from './coins.js'
import CoinLogo from './CoinLogo.jsx'
import CoinOptions from './CoinOptions.jsx'
import CompareChart from './CompareChart.jsx'
import CompareTabs from './CompareTabs.jsx'
import { formatDate, formatCash } from './format.js'
import { inRange, RANGES, withPrice } from './ranges.js'
import Segmented from './Segmented.jsx'
import { useCandles } from './useCandles.js'

export const MAX_COINS = 5
const REFRESH_MS = 60 * 1000

// Κάθε νόμισμα κρατά το χρώμα του όσο μένει στη σύγκριση, ακόμη κι αν αφαιρεθεί κάποιο άλλο
function useColors(selected) {
  const slots = useRef({})
  return useMemo(() => {
    const next = {}
    for (const s of selected) if (slots.current[s]) next[s] = slots.current[s]
    for (const s of selected) {
      if (!next[s]) next[s] = [1, 2, 3, 4, 5].find((n) => !Object.values(next).includes(n))
    }
    slots.current = next
    return next
  }, [selected])
}

export default function Compare({ symbols, selected, tickers, theme, onChange }) {
  const [range, setRange] = useState('MONTH')
  const candles = useCandles(selected, range, REFRESH_MS)
  const colors = useColors(selected)

  const lines = useMemo(() => selected.filter((s) => candles[s]?.length > 1).map((s) => {
    const base = candles[s]
    const rows = withPrice(inRange(base, range), tickers[s]?.price, base[1].time - base[0].time)
    const start = rows[0].open
    return {
      symbol: s, color: `--line-${colors[s]}`, base, start: rows[0].time,
      low: Math.min(...rows.map((r) => r.low)), high: Math.max(...rows.map((r) => r.high)),
      points: rows.map((r) => ({ time: r.time, value: r.close / start - 1 })),
    }
  }), [selected, candles, tickers, range, colors])

  // Νομίσματα που βγήκαν μετά την αρχή του διαστήματος ξεκινούν από το 0% αργότερα από τα άλλα
  const earliest = Math.min(...lines.map((l) => l.start))
  const late = lines.filter((l) => l.start - earliest > 86400)

  return (
    <main className="space-y-5">
      <CompareTabs active="compare" />
      <section className="panel p-4 sm:p-5">
        <div className="mb-4">
          <h2 className="text-2xl font-bold">Σύγκριση νομισμάτων</h2>
          <p className="text-sm text-muted">Μεταβολή κάθε νομίσματος από την αρχή του διαστήματος.</p>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Segmented label="Διάστημα" options={RANGES} value={range} onChange={setRange} />
          <select value="" disabled={selected.length >= MAX_COINS} aria-label="Προσθήκη νομίσματος"
            onChange={(e) => onChange([...selected, e.target.value])}
            className="h-10 cursor-pointer rounded-xl bg-fill px-3 text-sm disabled:cursor-default disabled:text-muted">
            <option value="" disabled>{selected.length >= MAX_COINS ? `Έως ${MAX_COINS} νομίσματα` : 'Προσθήκη νομίσματος…'}</option>
            <CoinOptions symbols={symbols.filter((s) => !selected.includes(s))} />
          </select>
        </div>
        {lines.length
          ? <CompareChart lines={lines} view={range} daily={range === 'YEAR'} theme={theme} />
          : <p className="flex h-80 items-center justify-center text-sm text-muted sm:h-[29.25rem]">Φόρτωση…</p>}
        {late.map((l) => (
          <p key={l.symbol} className="mt-2 text-sm text-muted">Το {coinName(l.symbol)} έχει τιμές από {formatDate(l.start)}, οπότε η μεταβολή του μετρά από τότε.</p>
        ))}
      </section>

      <section className="relative overflow-x-auto panel p-4 sm:p-5">
        <table className="w-full text-right text-sm tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="py-2 text-left font-normal">Νόμισμα</th>
              {['Τιμή', 'Στο διάστημα', 'Χαμηλό', 'Υψηλό'].map((h) => <th key={h} className="pl-4 font-normal whitespace-nowrap">{h}</th>)}
              <th><span className="sr-only">Αφαίρεση</span></th>
            </tr>
          </thead>
          <tbody>
            {selected.map((s) => {
              const line = lines.find((l) => l.symbol === s)
              return (
                <tr key={s} className="h-14 border-t border-line">
                  <td className="text-left whitespace-nowrap">
                    <span aria-hidden="true" className="mr-2 inline-block h-1 w-4 rounded-full align-middle" style={{ background: `var(--line-${colors[s]})` }} />
                    <a href={`#/${s}`} className="inline-flex items-center gap-2.5 align-middle hover:underline"><CoinLogo symbol={s} size={30} /><span className="font-semibold">{coinName(s)}</span> <span className="text-xs text-muted">{ticker(s)}</span></a>
                  </td>
                  <td className="pl-4 whitespace-nowrap">{formatCash(tickers[s]?.price)}</td>
                  <td className="pl-4"><Change value={line?.points.at(-1).value} /></td>
                  <td className="pl-4 whitespace-nowrap">{formatCash(line?.low)}</td>
                  <td className="pl-4 whitespace-nowrap">{formatCash(line?.high)}</td>
                  <td className="pl-4">
                    {selected.length > 1 && (
                      <button type="button" aria-label={`Αφαίρεση ${coinName(s)}`} onClick={() => onChange(selected.filter((x) => x !== s))}
                        className="h-9 cursor-pointer rounded-xl bg-fill px-3 text-xs hover:bg-fill-strong">Αφαίρεση</button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </main>
  )
}
