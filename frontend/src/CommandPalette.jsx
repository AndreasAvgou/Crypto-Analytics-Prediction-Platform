import { useEffect, useRef, useState } from 'react'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinName, ticker } from './coins.js'
import { Star } from './FavoriteButton.jsx'
import { useFavorites } from './favorites.js'
import { formatCash } from './format.js'

const PAGES = [{ href: '#/', label: 'Αγορά' }, { href: '#/compare', label: 'Σύγκριση' }, { href: '#/together', label: 'Ποια κινούνται μαζί' }, { href: '#/volatility', label: 'Κατάταξη διακύμανσης' }, { href: '#/dca', label: 'Πρόβλεψη DCA' }]
const plain = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '') // χωρίς τόνους

// Αναζήτηση από παντού: Ctrl+K, βέλη και Enter
export default function CommandPalette({ symbols, tickers, open, onClose }) {
  const dialog = useRef(null)
  const list = useRef(null)
  const favorites = useFavorites()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (open && !dialog.current.open) {
      setQuery('')
      setActive(0)
      dialog.current.showModal()
    }
    if (!open) dialog.current.close()
  }, [open])

  useEffect(() => { list.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])

  const term = plain(query.trim())
  const items = [
    ...symbols.map((s) => ({ href: `#/${s}`, label: coinName(s), symbol: s })),
    ...PAGES,
  ].filter((i) => plain(`${i.label} ${i.symbol ? ticker(i.symbol) : ''}`).includes(term))

  function onKeyDown(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (step && items.length) {
      event.preventDefault()
      setActive((n) => (n + step + items.length) % items.length)
    }
    if (event.key === 'Enter' && items[active]) list.current.children[active].querySelector('a').click()
  }

  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose() }} aria-label="Αναζήτηση"
      className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-3xl bg-surface p-0 text-ink shadow-2xl ring-1 ring-line">
      <input type="search" autoFocus value={query} onKeyDown={onKeyDown} onChange={(e) => { setQuery(e.target.value); setActive(0) }}
        placeholder="Νόμισμα ή σελίδα…" aria-label="Νόμισμα ή σελίδα" className="h-16 w-full bg-transparent px-6 text-lg outline-none! placeholder:text-muted" />
      <ul ref={list} className="max-h-[50vh] overflow-y-auto border-t border-line p-2">
        {open && items.map((item, i) => (
          <li key={item.href}>
            <a href={item.href} onClick={onClose} onPointerMove={() => setActive(i)} tabIndex={-1}
              className={`flex items-center gap-3 rounded-xl px-4 py-2.5 ${i === active ? 'bg-fill-strong' : ''}`}>
              {item.symbol
                ? <CoinLogo symbol={item.symbol} size={32} />
                : <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-fill">→</span>}
              <span className="min-w-0 grow truncate font-medium">{item.label} {item.symbol && <span className="text-sm text-muted">{ticker(item.symbol)}</span>} {favorites.includes(item.symbol) && <Star className="-mt-0.5 size-3.5" />}</span>
              {item.symbol && (
                <span className="text-right text-sm tabular-nums">
                  <span className="block font-semibold">{formatCash(tickers[item.symbol]?.price)}</span>
                  <Change value={tickers[item.symbol]?.change} />
                </span>
              )}
            </a>
          </li>
        ))}
        {!items.length && <li className="px-4 py-6 text-center text-muted">Δεν βρέθηκε κάτι.</li>}
      </ul>
    </dialog>
  )
}
