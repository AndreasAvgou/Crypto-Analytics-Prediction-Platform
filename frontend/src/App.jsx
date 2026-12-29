import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { fetchSymbols } from './api.js'
import CoinList from './CoinList.jsx'
import { coinAccent } from './coins.js'
import CommandPalette from './CommandPalette.jsx'
import Compare, { MAX_COINS } from './Compare.jsx'
import { setCurrency, useCurrency } from './currency.js'
import Dashboard from './Dashboard.jsx'
import Dca from './Dca.jsx'
import { useFavorites } from './favorites.js'
import { formatPrice } from './format.js'
import Market from './Market.jsx'
import Segmented from './Segmented.jsx'
import Together from './Together.jsx'
import { useLivePrices } from './useLivePrices.js'
import VolatilityRanking from './VolatilityRanking.jsx'

// Η σελίδα είναι στη διεύθυνση, ώστε να δουλεύει το «πίσω»: #/ για την αγορά, #/BTCUSDT για ένα νόμισμα,
// #/compare/BTCUSDT,ETHUSDT για σύγκριση, #/dca/BTCUSDT για πρόβλεψη DCA,
// #/volatility για κατάταξη διακύμανσης, #/together/BTCUSDT για το ποια κινούνται μαζί
const readPage = () => window.location.hash.replace(/^#\/?/, '')

// Τα νομίσματα της σύγκρισης: από τη διεύθυνση, αλλιώς τα τελευταία που διάλεξες, αλλιώς τα τρία πρώτα
function comparedCoins(page, symbols) {
  const parse = (text) => [...new Set((text ?? '').split(','))].filter((s) => symbols.includes(s)).slice(0, MAX_COINS)
  return [parse(page.split('/')[1]), parse(localStorage.getItem('compare')), symbols.slice(0, 3)].find((list) => list.length) ?? []
}

// Ομαλή αλλαγή οθόνης όπου υποστηρίζεται, αλλιώς απλή
function withTransition(update) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update()
  const transition = document.startViewTransition(() => flushSync(update))
  transition.ready.catch(() => {}) // Διακόπτεται όταν ξεκινήσει αμέσως επόμενη
  return undefined
}

function NavLink({ href, active, children }) {
  return (
    <a href={href} aria-current={active ? 'page' : undefined}
      className={`rounded-xl px-[0.4rem] py-2 text-[0.8rem] font-medium transition-colors sm:px-4 sm:text-base ${active ? 'bg-ink text-page' : 'text-muted hover:text-ink'}`}>
      {children}
    </a>
  )
}

export default function App() {
  const [symbols, setSymbols] = useState([])
  const [page, setPage] = useState(readPage)
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const { tickers, connected, euro } = useLivePrices(symbols)
  const currency = useCurrency()
  const rate = euro && `1 € = ${formatPrice(euro.price, 4)} $`
  // Για τις λίστες. Το symbols κρατά τη σειρά του, για να μην ξανασυνδέονται οι ζωντανές τιμές σε κάθε αστέρι.
  const favorites = useFavorites()
  const favoritesFirst = useMemo(() => [...favorites.filter((s) => symbols.includes(s)), ...symbols.filter((s) => !favorites.includes(s))], [favorites, symbols])

  useEffect(() => {
    let timer
    const load = () => fetchSymbols().then(setSymbols).catch(() => { timer = setTimeout(load, 2000) })
    load()
    return () => clearTimeout(timer)
  }, [])

  // Το λογότυπο που πατήθηκε «μετακινείται» ως την κεφαλίδα του νομίσματος
  const clickedLogo = useRef(null)
  const shownPage = useRef(page)
  useEffect(() => {
    const onClick = (e) => { clickedLogo.current = e.target.closest?.('a, button')?.querySelector('[data-logo]') ?? null }
    const onChange = () => {
      const next = readPage()
      const [from, to] = [shownPage.current, next].map((p) => p.split('/')[0])
      shownPage.current = next
      if (from === to) { setPage(next); return }
      const logo = clickedLogo.current
      clickedLogo.current = null
      if (logo?.isConnected && to.endsWith('USDT')) {
        document.querySelectorAll('.hero-logo').forEach((el) => { el.style.viewTransitionName = 'none' })
        logo.style.viewTransitionName = 'coin-logo'
      }
      withTransition(() => {
        setPage(next)
        if (logo) queueMicrotask(() => { logo.style.viewTransitionName = '' })
      })
    }
    document.addEventListener('click', onClick, true)
    window.addEventListener('hashchange', onChange)
    return () => { document.removeEventListener('click', onClick, true); window.removeEventListener('hashchange', onChange) }
  }, [])

  const [searching, setSearching] = useState(false)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); setSearching((open) => !open) } // code: δουλεύει και με ελληνικό πληκτρολόγιο
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const symbol = symbols.includes(page) ? page : null // Χωρίς νόμισμα δείχνουμε την αγορά
  const onCoin = symbol !== null
  const onCompare = page.split('/')[0] === 'compare'
  const onDca = page.split('/')[0] === 'dca'
  const onVolatility = page.split('/')[0] === 'volatility'
  const onTogether = page.split('/')[0] === 'together'
  const onMarket = !onCoin && !onCompare && !onDca && !onVolatility && !onTogether
  const compared = useMemo(() => comparedCoins(page, symbols), [page, symbols])

  useEffect(() => { window.scrollTo(0, 0) }, [onCoin, onCompare, onDca, onVolatility, onTogether])
  useEffect(() => { if (symbol) localStorage.setItem('symbol', symbol) }, [symbol])

  useEffect(() => { if (onCompare && compared.length) localStorage.setItem('compare', compared.join(',')) }, [onCompare, compared])

  const saved = localStorage.getItem('symbol')
  const lastCoin = symbol ?? (symbols.includes(saved) ? saved : symbols[0])
  const pageCoin = symbols.includes(page.split('/')[1]) ? page.split('/')[1] : null
  const dcaCoin = pageCoin ?? lastCoin
  const togetherCoin = pageCoin ?? symbols[0]
  const litCoin = symbol ?? (onDca ? dcaCoin : onTogether ? togetherCoin : null)

  // Το φως του φόντου: χρώμα του νομίσματος, ή πράσινο και κόκκινο ανάλογα με την αγορά
  const moves = Object.values(tickers).map((t) => Math.sign(t.change)).reduce((sum, v) => sum + v, 0)
  const accent = litCoin ? coinAccent(litCoin, theme) : onCompare || onVolatility || !moves ? '#338ced' : moves > 0 ? '#12a150' : '#e5484d'
  useEffect(() => { document.documentElement.style.setProperty('--accent', accent) }, [accent])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', next)
    withTransition(() => {
      document.documentElement.dataset.theme = next
      setTheme(next)
    })
  }

  return (
    <div className="mx-auto max-w-[110rem] px-4 py-5 sm:px-6 2xl:px-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="contents items-center gap-6 sm:flex">
          <h1 className="flex items-center gap-2 text-[1.05rem] font-bold sm:gap-2.5 sm:text-xl">
            <img src="/icon.svg" alt="" className="size-8" />Crypto Analytics
          </h1>
          {lastCoin && (
            <nav aria-label="Σελίδες" className="order-last flex w-full gap-1 rounded-2xl bg-fill p-1 sm:order-none sm:w-auto">
              <NavLink href="#/" active={onMarket}>Αγορά</NavLink>
              <NavLink href={`#/${lastCoin}`} active={onCoin}>Νομίσματα</NavLink>
              <NavLink href="#/compare" active={onCompare || onTogether}>Σύγκριση</NavLink>
              <NavLink href="#/volatility" active={onVolatility}>Διακύμανση</NavLink>
              <NavLink href="#/dca" active={onDca}>DCA</NavLink>
            </nav>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2 text-sm sm:gap-3">
          {symbols.length > 0 && (
            <span className="inline-flex items-center gap-2 text-muted sm:mr-1">
              <span aria-hidden="true" className={connected ? 'text-good' : 'text-critical'}>{connected ? '●' : '▲'}</span>
              <span className="sr-only sm:not-sr-only">{connected ? 'Ζωντανά' : 'Σύνδεση…'}</span>
            </span>
          )}
          {rate && <span className="hidden whitespace-nowrap text-muted tabular-nums min-[90rem]:inline" title="Ζωντανή ισοτιμία από τη Binance">{rate}</span>}
          <span className="hidden sm:block"><Segmented label="Νόμισμα τιμών" value={currency} onChange={setCurrency} options={[['USD', '$', 'Τιμές σε δολάρια'], ['EUR', '€', 'Τιμές σε ευρώ']]} /></span>
          <button type="button" onClick={() => setCurrency(currency === 'EUR' ? 'USD' : 'EUR')} aria-label={currency === 'EUR' ? 'Τιμές σε δολάρια' : 'Τιμές σε ευρώ'}
            className="size-10 cursor-pointer rounded-xl bg-fill text-lg font-semibold transition-colors hover:bg-fill-strong sm:hidden">{currency === 'EUR' ? '€' : '$'}</button>
          <button type="button" onClick={() => setSearching(true)} aria-label="Αναζήτηση" className="flex h-10 cursor-pointer items-center gap-3 rounded-xl bg-fill px-3 text-muted transition-colors hover:bg-fill-strong">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
            <span className="hidden md:inline">Αναζήτηση</span><kbd className="hidden rounded-md bg-fill px-1.5 py-0.5 font-sans text-xs md:inline">Ctrl K</kbd>
          </button>
          <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Φωτεινό θέμα' : 'Σκούρο θέμα'} title={theme === 'dark' ? 'Φωτεινό θέμα' : 'Σκούρο θέμα'}
            className="grid size-10 cursor-pointer place-items-center rounded-xl bg-fill transition-colors hover:bg-fill-strong">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {theme === 'dark'
                ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
                : <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />}
            </svg>
          </button>
        </div>
      </header>
      <CommandPalette symbols={favoritesFirst} tickers={tickers} open={searching} onClose={() => setSearching(false)} />
      {!symbols.length && <p className="text-sm text-muted">Σύνδεση με την υπηρεσία…</p>}
      {symbols.length > 0 && onMarket && <Market symbols={symbols} tickers={tickers} rate={rate} theme={theme} />}
      {symbols.length > 0 && onVolatility && <VolatilityRanking symbols={symbols} tickers={tickers} />}
      {onDca && dcaCoin && (
        <Dca symbols={favoritesFirst} symbol={dcaCoin} live={tickers[dcaCoin]} theme={theme} onSelect={(s) => window.location.replace(`#/dca/${s}`)} />
      )}
      {symbols.length > 0 && onCompare && (
        <Compare symbols={favoritesFirst} selected={compared} tickers={tickers} theme={theme}
          onChange={(next) => window.location.replace(`#/compare/${next.join(',')}`)} />
      )}
      {onTogether && togetherCoin && (
        <Together symbols={favoritesFirst} reference={togetherCoin} onSelect={(s) => window.location.replace(`#/together/${s}`)} />
      )}
      {onCoin && (
        <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <CoinList symbols={favoritesFirst} tickers={tickers} selected={symbol} onSelect={(s) => { window.location.hash = `/${s}` }} />
          <Dashboard key={symbol} symbol={symbol} symbols={favoritesFirst} tickers={tickers} euro={euro} theme={theme} />
        </div>
      )}
    </div>
  )
}
