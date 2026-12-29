import { useState } from 'react'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinName, ticker } from './coins.js'
import FavoriteButton from './FavoriteButton.jsx'
import { useFavorites } from './favorites.js'
import { formatCompact, formatUsd } from './format.js'
import Sparkline from './Sparkline.jsx'

const weekChange = (live, candles) => (live && candles ? live.price / candles[0].open - 1 : undefined)

const COLUMNS = [
  ['name', 'Νόμισμα', (s) => coinName(s)],
  ['price', 'Τιμή', (s, live) => live?.price],
  ['day', '24 ώρες', (s, live) => live?.change],
  ['week', '7 ημέρες', (s, live, candles) => weekChange(live, candles)],
  ['volume', 'Όγκος 24ώρου', (s, live) => live?.volume],
]

// snapshot: τιμές που αλλάζουν αραιά, ώστε οι γραμμές να μην αλλάζουν θέση την ώρα που διαβάζεις
export default function MarketTable({ symbols, snapshot, tickers, candles }) {
  const [sort, setSort] = useState({ id: 'volume', dir: -1 })
  const [query, setQuery] = useState('')
  const favorites = useFavorites()

  const valueOf = COLUMNS.find(([id]) => id === sort.id)[2]
  const term = query.trim().toLowerCase()
  const rows = symbols
    .filter((s) => `${coinName(s)} ${ticker(s)}`.toLowerCase().includes(term))
    .map((s) => ({ s, favorite: favorites.includes(s), value: valueOf(s, snapshot[s], candles[s]) }))
    .sort((a, b) => {
      if (a.favorite !== b.favorite) return b.favorite - a.favorite
      if (a.value === undefined || b.value === undefined) return (a.value === undefined) - (b.value === undefined)
      return sort.dir * (typeof a.value === 'string' ? a.value.localeCompare(b.value) : a.value - b.value)
    })

  const toggle = (id) => setSort((c) => (c.id === id ? { id, dir: -c.dir } : { id, dir: id === 'name' ? 1 : -1 }))

  return (
    <section className="panel p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Όλα τα νομίσματα</h2>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Αναζήτηση σε ${symbols.length} νομίσματα`}
          aria-label="Αναζήτηση νομίσματος" className="h-10 w-64 max-w-full rounded-xl bg-fill px-4 text-sm placeholder:text-muted" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm tabular-nums">
          <thead className="text-muted">
            <tr>
              <th><span className="sr-only">Αγαπημένο</span></th>
              {COLUMNS.map(([id, label]) => (
                <th key={id} aria-sort={sort.id === id ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}
                  className={`py-2 font-normal whitespace-nowrap ${id === 'name' ? 'text-left' : 'pl-4'}`}>
                  <button type="button" onClick={() => toggle(id)} className={`inline-flex cursor-pointer gap-1 hover:text-ink ${id === 'name' ? 'flex-row-reverse' : ''} ${sort.id === id ? 'text-ink' : ''}`}>
                    {sort.id === id && <span aria-hidden="true">{sort.dir > 0 ? '↑' : '↓'}</span>}{label}
                  </button>
                </th>
              ))}
              <th className="hidden py-2 pl-6 font-normal whitespace-nowrap sm:table-cell">Πορεία 7 ημερών</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ s, favorite }, i) => {
              const live = tickers[s]
              return (
                <tr key={s} className={`relative transition-colors hover:bg-fill ${!favorite && rows[i - 1]?.favorite ? 'border-t-2 border-star/60' : 'border-t border-line'}`}>
                  <td className="w-10"><FavoriteButton symbol={s} /></td>
                  <td className="py-2.5 pr-2 text-left">
                    <a href={`#/${s}`} className="inline-flex items-center gap-3 after:absolute after:inset-0">
                      <CoinLogo symbol={s} size={32} />
                      <span><span className="block leading-tight font-semibold">{coinName(s)}</span> <span className="text-xs text-muted">{ticker(s)}</span></span>
                    </a>
                  </td>
                  <td className="pl-4 font-semibold whitespace-nowrap">{formatUsd(live?.price)}</td>
                  <td className="pl-4"><Change value={live?.change} /></td>
                  <td className="pl-4"><Change value={weekChange(live, candles[s])} /></td>
                  <td className="pl-4 whitespace-nowrap">{formatCompact(live?.volume)} $</td>
                  <td className="hidden pl-6 sm:table-cell"><span className="inline-block align-middle"><Sparkline candles={candles[s]} width={128} height={34} /></span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!rows.length && <p className="py-4 text-sm text-muted">Δεν βρέθηκε νόμισμα.</p>}
      </div>
    </section>
  )
}
