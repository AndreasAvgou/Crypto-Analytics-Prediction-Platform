import { useEffect, useState } from 'react'
import { fetchSymbols } from './api.js'
import CoinList from './CoinList.jsx'
import Dashboard from './Dashboard.jsx'
import { useLivePrices } from './useLivePrices.js'

export default function App() {
  const [symbols, setSymbols] = useState([])
  const [selected, setSelected] = useState(() => localStorage.getItem('symbol'))
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const { tickers, connected } = useLivePrices(symbols)

  useEffect(() => {
    let timer
    const load = () => fetchSymbols().then(setSymbols).catch(() => { timer = setTimeout(load, 2000) })
    load()
    return () => clearTimeout(timer)
  }, [])

  const symbol = symbols.includes(selected) ? selected : symbols[0]

  function select(next) {
    localStorage.setItem('symbol', next)
    setSelected(next)
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', next)
    document.documentElement.dataset.theme = next
    setTheme(next)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-lg font-semibold">
          <img src="/icon.svg" alt="" className="size-7" />Crypto Analytics
        </h1>
        <div className="flex items-center gap-4 text-sm">
          {symbol && (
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
      {symbol ? (
        <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <CoinList symbols={symbols} tickers={tickers} selected={symbol} onSelect={select} />
          <Dashboard key={symbol} symbol={symbol} live={tickers[symbol]} theme={theme} />
        </div>
      ) : <p className="text-sm text-muted">Σύνδεση με την υπηρεσία…</p>}
    </div>
  )
}
