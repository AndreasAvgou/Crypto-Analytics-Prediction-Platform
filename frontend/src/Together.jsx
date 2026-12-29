import { useMemo, useState } from 'react'
import CoinLogo from './CoinLogo.jsx'
import CoinOptions from './CoinOptions.jsx'
import { coinName, ticker } from './coins.js'
import CompareTabs from './CompareTabs.jsx'
import { dailyMoves, fallingShare, relation, worstDays } from './correlation.js'
import FavoriteButton from './FavoriteButton.jsx'
import { useFavorites } from './favorites.js'
import { formatPercent, formatPrice } from './format.js'
import Segmented from './Segmented.jsx'
import { useCandles } from './useCandles.js'

// 363: τόσες μεταβολές βγαίνουν από 365 κεριά, αφού η πρώτη και η σημερινή μέρα δεν έχουν
const PERIODS = [[30, '30Η', '30 ημέρες'], [90, '90Η', '90 ημέρες'], [363, '1Ε', '1 έτος']]
const TOGETHER = 0.6
const LEVELS = [[0.8, 'Σχεδόν πάντα μαζί'], [TOGETHER, 'Συχνά μαζί'], [0.3, 'Λίγο μαζί'], [-0.3, 'Δικό του δρόμο'], [-1.01, 'Συχνά αντίθετα']]
const levelOf = (degree) => LEVELS.find(([from]) => degree >= from)[1]
const MATRIX_MAX = 10
const MATRIX_DEFAULT = 8
const WORST = 10

const formatDegree = (v) => formatPrice(v, 2)

function Stat({ label, children, note }) {
  return (
    <div className="panel p-4 sm:p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1.5 text-2xl font-semibold">{children}</dd>
      <dd className="mt-1 text-sm text-muted">{note}</dd>
    </div>
  )
}

const CoinInline = ({ symbol }) => <span className="inline-flex items-center gap-2.5"><CoinLogo symbol={symbol} size={28} />{coinName(symbol)}</span>

function Matrix({ coins, moves, days, own }) {
  const rows = coins.map((a) => coins.map((b) => (a === b ? null : relation(moves[a], moves[b], days)?.degree)))
  const pairs = rows.flatMap((row, i) => row.slice(i + 1)).filter(Number.isFinite)
  const average = pairs.reduce((sum, v) => sum + v, 0) / pairs.length
  return (
    <section className="panel p-4 sm:p-5">
      <h3 className="text-2xl font-bold">{own ? 'Τα αγαπημένα σου μεταξύ τους' : 'Τα πρώτα της λίστας μεταξύ τους'}</h3>
      <p className="mt-1 text-sm text-muted">
        {average >= TOGETHER ? 'Κινούνται συχνά σαν ένα: όταν πέφτει το ένα, συνήθως πέφτουν και τα άλλα.'
          : average >= 0.3 ? 'Έχουν κάτι κοινό, αλλά δεν πηγαίνουν πάντα μαζί.' : 'Κάνουν αρκετά διαφορετικό δρόμο το ένα από το άλλο.'}
        {' '}Μέσος βαθμός {formatDegree(average)}.{!own && ' Βάλε αστέρι σε τουλάχιστον 2 νομίσματα για να δεις τα δικά σου.'}
      </p>
      <div className="relative mt-4 overflow-x-auto">
        <table className="w-full table-fixed border-separate border-spacing-1 text-center text-sm tabular-nums" style={{ minWidth: `${coins.length * 3.2 + 4}rem` }}>
          <thead>
            <tr>
              <th className="w-16"><span className="sr-only">Νόμισμα</span></th>
              {coins.map((s) => <th key={s} scope="col" className="pb-1 font-medium"><CoinLogo symbol={s} size={24} className="mx-auto mb-1" /><span className="text-xs text-muted">{ticker(s)}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {coins.map((a, i) => (
              <tr key={a}>
                <th scope="row" className="text-left text-xs font-medium">{ticker(a)}</th>
                {coins.map((b, j) => {
                  const degree = rows[i][j]
                  return a === b ? <td key={b} />
                    : (
                      <td key={b} title={Number.isFinite(degree) ? `${coinName(a)} και ${coinName(b)}: ${levelOf(degree).toLowerCase()}` : undefined} className="h-10 rounded-lg"
                        style={{ background: `color-mix(in oklab, var(--series) ${Math.round(Math.max(0, degree || 0) ** 1.5 * 70)}%, var(--flat))` }}>
                        {formatDegree(degree)}
                      </td>
                    )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function Together({ symbols, reference, onSelect }) {
  const [days, setDays] = useState(90)
  const favorites = useFavorites()
  const candles = useCandles(symbols, 'YEAR')
  const loaded = symbols.filter((s) => candles[s]?.length > 2)
  // Οι σειρές εμφανίζονται όταν έχουν έρθει σχεδόν όλα, για να μην αλλάζουν θέση την ώρα που φορτώνουν
  const ready = candles[reference] && loaded.length >= symbols.length * 0.9

  const moves = useMemo(() => Object.fromEntries(Object.entries(candles).map(([s, rows]) => [s, dailyMoves(rows)])), [candles])
  const list = useMemo(() => (ready
    ? loaded.filter((s) => s !== reference).map((s) => ({ symbol: s, ...relation(moves[reference], moves[s], days) }))
      .filter((r) => r.days).sort((a, b) => b.degree - a.degree).map((r, i) => ({ ...r, place: i + 1 }))
    : []), [ready, moves, reference, days])

  const picker = (
    <div className="flex flex-wrap items-center gap-3">
      <select value={reference} onChange={(e) => onSelect(e.target.value)} aria-label="Νόμισμα αναφοράς" className="h-10 cursor-pointer rounded-xl bg-fill px-3 text-sm"><CoinOptions symbols={symbols} /></select>
      <Segmented label="Διάστημα" options={PERIODS} value={days} onChange={setDays} />
    </div>
  )
  if (!ready || !list.length) {
    return (
      <main className="space-y-5">
        <CompareTabs active="together" />
        {ready ? <><p className="panel p-6">Το {coinName(reference)} δεν έχει αρκετό ιστορικό για αυτό το διάστημα.</p>{picker}</>
          : <><p className="px-1 text-muted">Φόρτωση ιστορικού, {loaded.length} από {symbols.length}…</p><div className="skeleton h-32" /><div className="skeleton h-[36rem]" /></>}
      </main>
    )
  }

  const name = coinName(reference)
  const span = Math.min(days, moves[reference].size)
  const together = list.filter((r) => r.degree >= TOGETHER).length
  const others = list.map((r) => moves[r.symbol])
  const worst = fallingShare(others, worstDays(moves[reference], WORST))
  const usual = fallingShare(others, [...moves[reference].keys()])
  const rows = list.map((r) => ({ ...r, favorite: favorites.includes(r.symbol) })).sort((a, b) => b.favorite - a.favorite)
  const own = favorites.filter((s) => loaded.includes(s)).slice(0, MATRIX_MAX)
  const matrix = own.length > 1 ? own : loaded.slice(0, MATRIX_DEFAULT)
  const missing = symbols.filter((s) => s !== reference && !list.some((r) => r.symbol === s))

  return (
    <main className="rise space-y-6">
      <CompareTabs active="together" />
      <section className="px-1">
        <h2 className="text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">{together} από τα {list.length} νομίσματα κινούνται συχνά μαζί με το {name}</h2>
        <p className="mt-3 mb-5 text-lg text-muted">Μετράμε αν ανεβαίνουν και πέφτουν τις ίδιες μέρες, όχι αν έχουν το ίδιο κέρδος.</p>
        {picker}
        {span < days && <p className="mt-3 text-sm text-muted">Το {name} έχει ιστορικό μόνο {span} ημερών, οπότε μετράμε από τότε.</p>}
      </section>
      <dl className="grid gap-5 md:grid-cols-3">
        <Stat label={`Πιο δεμένο με το ${name}`} note={`Ίδια κατεύθυνση στο ${formatPercent(list[0].sameDirection)} των ημερών.`}><CoinInline symbol={list[0].symbol} /></Stat>
        <Stat label="Πιο ανεξάρτητο" note={`Ίδια κατεύθυνση στο ${formatPercent(list.at(-1).sameDirection)} των ημερών.`}><CoinInline symbol={list.at(-1).symbol} /></Stat>
        <Stat label={`Στις ${WORST} χειρότερες μέρες του ${name}`} note={`Τον τελευταίο χρόνο, κατά μέσο όρο. Μια οποιαδήποτε μέρα πέφτει το ${formatPercent(usual)}.`}>έπεσε το {formatPercent(worst)} των άλλων</Stat>
      </dl>
      <Matrix coins={matrix} moves={moves} days={days} own={own.length > 1} />
      <section className="panel p-4 sm:p-5">
        <h3 className="text-2xl font-bold">Πόσο ακολουθεί το καθένα το {name}</h3>
        <p className="mt-1 mb-3 text-sm text-muted">Βαθμός 1 σημαίνει πάντα μαζί, 0 καμία σχέση. Με κλικ βλέπεις τα δύο στο ίδιο γράφημα.</p>
        <div className="relative overflow-x-auto">
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="text-muted">
              <tr>
                <th><span className="sr-only">Αγαπημένο</span></th>
                <th className="hidden py-2 pr-3 text-left font-normal sm:table-cell"><span className="sr-only">Θέση</span></th>
                <th className="py-2 text-left font-normal">Νόμισμα</th>
                <th className="w-[38%] py-2 pl-3 text-left font-normal sm:pl-8">Βαθμός</th>
                <th className="hidden py-2 pl-6 font-normal md:table-cell">Ίδια κατεύθυνση</th>
                <th className="hidden py-2 pl-6 font-normal md:table-cell">Για κάθε 1% του {ticker(reference)}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.symbol} className={`relative transition-colors hover:bg-fill ${!r.favorite && rows[i - 1]?.favorite ? 'border-t-2 border-star/60' : 'border-t border-line'}`}>
                  <td className="w-8 sm:w-10"><FavoriteButton symbol={r.symbol} className="size-7 text-muted hover:bg-fill-strong sm:size-8" /></td>
                  <td className="hidden py-2.5 pr-3 text-left text-muted sm:table-cell">{r.place}</td>
                  <td className="py-2.5 text-left">
                    <a href={`#/compare/${reference},${r.symbol}`} className="inline-flex items-center gap-2 after:absolute after:inset-0 sm:gap-3">
                      <CoinLogo symbol={r.symbol} size={32} />
                      <span><span className="block leading-tight font-semibold">{coinName(r.symbol)}</span> <span className="text-xs text-muted">{ticker(r.symbol)}{r.days < span && `, από ${r.days} ημέρες`}</span></span>
                    </a>
                  </td>
                  <td className="pl-3 text-left sm:pl-8">
                    <span className="flex items-center gap-3">
                      <span aria-hidden="true" className="h-2 min-w-0 grow overflow-hidden rounded-full bg-fill-strong"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(0, r.degree) * 100}%` }} /></span>
                      <span className="w-10 text-right font-semibold">{formatDegree(r.degree)}</span>
                    </span>
                    <span className="text-xs text-muted">{levelOf(r.degree)}</span>
                  </td>
                  <td className="hidden pl-6 whitespace-nowrap md:table-cell">{formatPercent(r.sameDirection)} των ημερών</td>
                  <td className="hidden pl-6 whitespace-nowrap md:table-cell">{r.degree >= 0.3 ? `περίπου ${formatPrice(r.response, 1)}%` : <span className="text-muted">Χωρίς σαφή σχέση</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {missing.length > 0 && <p className="mt-3 text-sm text-muted">Δεν υπάρχει αρκετό ιστορικό για: {missing.map(coinName).join(', ')}.</p>}
      </section>
      <p className="px-1 text-sm text-muted">
        Υπολογίζεται από τις ημερήσιες μεταβολές, χωρίς τη σημερινή μέρα. Δείχνει το παρελθόν και μπορεί να αλλάξει: στη δοκιμή, από όσα
        κινούνταν συχνά μαζί με το Bitcoin για 90 ημέρες, περίπου 8 στα 10 συνέχισαν και τον επόμενο μήνα.
      </p>
    </main>
  )
}
