import { useEffect, useMemo, useState } from 'react'
import { fetchSymbols } from './api.js'
import CoinList from './CoinList.jsx'
import Compare, { MAX_COINS } from './Compare.jsx'
import Dashboard from './Dashboard.jsx'
import Market from './Market.jsx'
import { useLivePrices } from './useLivePrices.js'

// Η σελίδα είναι στη διεύθυνση, ώστε να δουλεύει το «πίσω»: #/ για την αγορά, #/BTCUSDT για ένα νόμισμα,
// #/compare/BTCUSDT,ETHUSDT για σύγκριση
const readPage = () => window.location.hash.replace(/^#\/?/, '')

// Τα νομίσματα της σύγκρισης: από τη διεύθυνση, αλλιώς τα τελευταία που διάλεξες, αλλιώς τα τρία πρώτα
function comparedCoins(page, symbols) {
  const parse = (text) => [...new Set((text ?? '').split(','))].filter((s) => symbols.includes(s)).slice(0, MAX_COINS)
  return [parse(page.split('/')[1]), parse(localStorage.getItem('compare')), symbols.slice(0, 3)].find((list) => list.length) ?? []
}

function NavLink({ href, active, children }) {
  return (
    <a href={href} aria-current={active ? 'page' : undefined}
      className={`rounded-md px-3 py-1.5 transition-colors ${active ? 'bg-ink text-surface' : 'text-muted hover:text-ink'}`}>
      {children}
    </a>
  )
}

export default function App() {
  const [symbols, setSymbols] = useState([])
  const [page, setPage] = useState(readPage)
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const { tickers, connected } = useLivePrices(symbols)

  useEffect(() => {
    let timer
    const load = () => fetchSymbols().then(setSymbols).catch(() => { timer = setTimeout(load, 2000) })
    load()
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const onChange = () => setPage(readPage())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const symbol = symbols.includes(page) ? page : null // Χωρίς νόμισμα δείχνουμε την αγορά
  const onCoin = symbol !== null
  const onCompare = page.split('/')[0] === 'compare'
  const compared = useMemo(() => comparedCoins(page, symbols), [page, symbols])

  useEffect(() => { window.scrollTo(0, 0) }, [onCoin, onCompare])
  useEffect(() => { if (symbol) localStorage.setItem('symbol', symbol) }, [symbol])

  useEffect(() => { if (onCompare && compared.length) localStorage.setItem('compare', compared.join(',')) }, [onCompare, compared])

  const saved = localStorage.getItem('symbol')
  const lastCoin = symbol ?? (symbols.includes(saved) ? saved : symbols[0])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', next)
    document.documentElement.dataset.theme = next
    setTheme(next)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            <img src="/icon.svg" alt="" className="size-7" />Crypto Analytics
          </h1>
          {lastCoin && (
            <nav aria-label="Σελίδες" className="flex gap-1 text-sm">
              <NavLink href="#/" active={!onCoin && !onCompare}>Αγορά</NavLink>
              <NavLink href={`#/${lastCoin}`} active={onCoin}>Νομίσματα</NavLink>
              <NavLink href="#/compare" active={onCompare}>Σύγκριση</NavLink>
            </nav>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm">
          {symbols.length > 0 && (
            <span className="inline-flex items-center gap-2 text-muted">
              <span aria-hidden="true" className={connected ? 'text-good' : 'text-critical'}>{connected ? '●' : '▲'}</span>
              {connected ? 'Ζωντανά' : 'Σύνδεση…'}
            </span>
          )}
          <button type="button" onClick={toggleTheme} className="h-9 cursor-pointer rounded-md border border-line bg-surface px-3">
            {theme === 'dark' ? 'Φωτεινό' : 'Σκούρο'}
          </button>
        </div>
      </header>
      {!symbols.length && <p className="text-sm text-muted">Σύνδεση με την υπηρεσία…</p>}
      {symbols.length > 0 && !onCoin && !onCompare && <Market symbols={symbols} tickers={tickers} />}
      {symbols.length > 0 && onCompare && (
        <Compare symbols={symbols} selected={compared} tickers={tickers} theme={theme}
          onChange={(next) => window.location.replace(`#/compare/${next.join(',')}`)} />
      )}
      {onCoin && (
        <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <CoinList symbols={symbols} tickers={tickers} selected={symbol} onSelect={(s) => { window.location.hash = `/${s}` }} />
          <Dashboard key={symbol} symbol={symbol} live={tickers[symbol]} theme={theme} />
        </div>
      )}
    </div>
  )
}
