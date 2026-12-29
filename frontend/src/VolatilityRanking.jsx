import { useEffect, useState } from 'react'
import { fetchAllVolatility } from './api.js'
import CoinLogo from './CoinLogo.jsx'
import { coinName, ticker } from './coins.js'
import { useCurrency } from './currency.js'
import FavoriteButton from './FavoriteButton.jsx'
import { useFavorites } from './favorites.js'
import { formatDateTime, formatPercent, formatPrice, formatCash } from './format.js'
import Segmented from './Segmented.jsx'
import { LevelBars, LEVELS, levelStep } from './VolatilityPanel.jsx'

const REFRESH_MS = 10 * 60 * 1000 // Αλλάζει μία φορά την ώρα
const RETRY_MS = 15 * 1000
const USUAL = 2 // Η θέση του «Όπως συνήθως» στο LEVELS

const move = (f) => f.high / f.price - 1
const ORDERS = [
  ['wild', 'Πιο έντονα', 'Μεγαλύτερη αναμενόμενη κίνηση πρώτα', (a, b) => move(b) - move(a)],
  ['calm', 'Πιο ήρεμα', 'Μικρότερη αναμενόμενη κίνηση πρώτα', (a, b) => move(a) - move(b)],
  // Όσα έχουν λίγο ιστορικό δεν έχουν level και πάνε τελευταία
  ['unusual', 'Ασυνήθιστα', 'Πιο έντονα από ό,τι συνηθίζει το ίδιο το νόμισμα', (a, b) => (b.level ?? -1) - (a.level ?? -1)],
]

function Headline({ forecasts }) {
  const steps = forecasts.filter((f) => f.level !== null).map((f) => levelStep(f.level))
  const wilder = steps.filter((s) => s > USUAL).length
  const calmer = steps.filter((s) => s < USUAL).length
  const [count, word] = wilder > calmer ? [wilder, 'έντονα'] : [calmer, 'ήρεμα']
  return (
    <>
      <h2 className="text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">{count} από τα {steps.length} νομίσματα πιο {word}</h2>
      <p className="mt-3 text-lg text-muted">από το συνηθισμένο τους, για τις επόμενες 24 ώρες. Πιο έντονα {wilder}, όπως συνήθως {steps.length - wilder - calmer}, πιο ήρεμα {calmer}.</p>
    </>
  )
}

// Μήκος ράβδου: τα όρια της πρόβλεψης. Γραμμή: πόσο έχει ήδη κινηθεί η τιμή.
function RangeBar({ forecast, price, scale }) {
  const at = (value) => Math.min(100, Math.max(0, 50 + ((value / forecast.price - 1) / scale) * 50))
  const outside = price < forecast.low || price > forecast.high
  return (
    <div className="relative h-7 min-w-36" aria-hidden="true">
      <div className="absolute inset-y-0 left-1/2 border-l border-line" />
      <div className="absolute inset-y-2 rounded-full bg-accent/55" style={{ left: `${at(forecast.low)}%`, right: `${100 - at(forecast.high)}%` }} />
      {price && <div className={`absolute inset-y-0.5 w-1 -translate-x-1/2 rounded-full ring-2 ring-surface ${outside ? 'bg-critical' : 'bg-ink'}`} style={{ left: `${at(price)}%` }} />}
    </div>
  )
}

export default function VolatilityRanking({ symbols, tickers }) {
  const [{ forecasts, failed }, setState] = useState({})
  const [order, setOrder] = useState('wild')
  const favorites = useFavorites()
  const currency = useCurrency()

  useEffect(() => {
    let stopped = false
    let timer
    setState({})
    const load = () => fetchAllVolatility()
      .then((list) => {
        if (stopped) return
        if (list.length) setState({ forecasts: list })
        else setState((s) => ({ ...s, failed: true }))
        timer = setTimeout(load, list.length < symbols.length ? RETRY_MS : REFRESH_MS)
      })
      .catch(() => {
        if (stopped) return
        setState((s) => ({ ...s, failed: true }))
        timer = setTimeout(load, RETRY_MS)
      })
    load()
    return () => { stopped = true; clearTimeout(timer) }
  }, [symbols, currency])

  if (!forecasts) {
    return (
      <main className="rise space-y-5">
        {failed ? <p className="panel p-6">Η πρόβλεψη απέτυχε. Θα γίνει νέα προσπάθεια σε λίγο.</p>
          : <><div className="skeleton h-32" /><div className="skeleton h-[40rem]"><span className="sr-only">Υπολογισμός…</span></div></>}
      </main>
    )
  }

  // Τα αγαπημένα ανεβαίνουν πάνω, αλλά κρατούν τον αριθμό της πραγματικής τους θέσης
  const rows = forecasts.toSorted(ORDERS.find(([id]) => id === order)[3])
    .map((f, i) => ({ f, place: i + 1, favorite: favorites.includes(f.symbol) }))
    .sort((a, b) => b.favorite - a.favorite)
  const scale = Math.max(...forecasts.map(move))
  const missing = symbols.filter((s) => !forecasts.some((f) => f.symbol === s))

  return (
    <main className="rise space-y-6">
      <section className="px-1 pt-3"><Headline forecasts={forecasts} /></section>
      <section className="panel p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-2xl font-bold">Κατάταξη διακύμανσης</h3>
          <Segmented label="Σειρά" value={order} onChange={setOrder} options={ORDERS} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="text-muted">
              <tr>
                <th><span className="sr-only">Αγαπημένο</span></th>
                <th className="hidden py-2 pr-3 text-left sm:table-cell font-normal"><span className="sr-only">Θέση</span></th>
                <th className="py-2 text-left font-normal">Νόμισμα</th>
                <th className="py-2 pl-2 font-normal sm:pl-4">Κίνηση έως</th>
                <th className="hidden w-[30%] py-2 pl-6 text-center font-normal md:table-cell">Όρια και τωρινή τιμή</th>
                <th className="hidden py-2 pl-6 font-normal lg:table-cell">Κάτω όριο</th>
                <th className="hidden py-2 pl-6 font-normal lg:table-cell">Πάνω όριο</th>
                <th className="py-2 pl-3 text-left font-normal sm:pl-8">Από το συνηθισμένο</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ f, place, favorite }, i) => {
                const step = f.level === null ? null : levelStep(f.level)
                return (
                  <tr key={f.symbol} className={`relative transition-colors hover:bg-fill ${!favorite && rows[i - 1]?.favorite ? 'border-t-2 border-star/60' : 'border-t border-line'}`}>
                    <td className="w-8 sm:w-10"><FavoriteButton symbol={f.symbol} className="size-7 text-muted hover:bg-fill-strong sm:size-8" /></td>
                    <td className="hidden py-2.5 pr-3 text-left text-muted sm:table-cell">{place}</td>
                    <td className="py-2.5 text-left">
                      <a href={`#/${f.symbol}`} className="inline-flex items-center gap-2 sm:gap-3 after:absolute after:inset-0">
                        <CoinLogo symbol={f.symbol} size={32} />
                        <span><span className="block leading-tight font-semibold">{coinName(f.symbol)}</span> <span className="text-xs text-muted">{ticker(f.symbol)}</span></span>
                      </a>
                    </td>
                    <td className="pl-2 text-base sm:pl-4 font-semibold whitespace-nowrap">±{formatPrice(move(f) * 100, 1)}%</td>
                    <td className="hidden pl-6 md:table-cell"><RangeBar forecast={f} price={tickers[f.symbol]?.price} scale={scale} /></td>
                    <td className="hidden pl-6 whitespace-nowrap lg:table-cell">{formatCash(f.low)}</td>
                    <td className="hidden pl-6 whitespace-nowrap lg:table-cell">{formatCash(f.high)}</td>
                    <td className="pl-3 text-left sm:pl-8">
                      {step === null ? <span className="text-muted">Λίγο ιστορικό</span>
                        : <><LevelBars step={step} className="h-1.5 w-16 sm:w-24" /><span className="mt-1 block text-xs text-muted">{LEVELS[step].replace(' από το συνηθισμένο', '')}</span></>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {missing.length > 0 && <p className="mt-3 text-sm text-muted">Δεν υπάρχει ακόμη πρόβλεψη για: {missing.map(coinName).join(', ')}.</p>}
      </section>
      <p className="px-1 text-sm text-muted">
        Ισχύει έως {formatDateTime(forecasts[0].end)} και ανανεώνεται κάθε ώρα. Στη δοκιμή, η τιμή έμεινε μέσα στα όρια στο {formatPercent(forecasts[0].metrics.coverage)} των
        περιπτώσεων. Η στήλη «Από το συνηθισμένο» συγκρίνει κάθε νόμισμα με τον εαυτό του τον τελευταίο χρόνο, γιατί κάποια κινούνται πάντα πιο έντονα.
        Δεν δείχνει αν θα ανέβει ή θα πέσει.
      </p>
    </main>
  )
}
