import { useState } from 'react'
import CoinOptions from './CoinOptions.jsx'
import { ticker } from './coins.js'
import { useCurrency } from './currency.js'
import { digitsFor, formatPrice, parseAmount } from './format.js'

const CASH = { EUR: ['€', 'Ευρώ (€)'], USD: ['$', 'Δολάριο ($)'] }
const unitName = (unit) => CASH[unit]?.[0] ?? ticker(unit)

// Τα χρήματα με λεπτά, τα νομίσματα με όσα δεκαδικά χρειάζονται για να μη χάνεται ποσό
function formatAmount(value, unit) {
  if (!Number.isFinite(value)) return '–'
  if (CASH[unit]) return formatPrice(value, value >= 1 || value === 0 ? 2 : digitsFor(value))
  return value.toLocaleString('el-GR', { maximumSignificantDigits: 8, maximumFractionDigits: 12, roundingPriority: 'lessPrecision' })
}

function Side({ label, unit, symbols, value, onValue, onUnit }) {
  return (
    <div className="flex min-w-0 flex-1 rounded-2xl bg-fill focus-within:outline-2 focus-within:outline-accent">
      <input type="text" inputMode="decimal" aria-label={`Ποσό ${label}`} value={value} onChange={(e) => onValue(e.target.value)}
        onFocus={(e) => e.target.select()} className="h-14 w-0 min-w-0 grow bg-transparent pl-4 text-xl font-semibold tabular-nums outline-none!" />
      <select aria-label={`Μονάδα ${label}`} value={unit} onChange={(e) => onUnit(e.target.value)} className="w-40 shrink-0 cursor-pointer rounded-r-2xl border-l border-line bg-transparent px-3 text-sm">
        <optgroup label="Χρήματα">{Object.entries(CASH).map(([id, [, name]]) => <option key={id} value={id}>{name}</option>)}</optgroup>
        <optgroup label="Νομίσματα"><CoinOptions symbols={symbols} /></optgroup>
      </select>
    </div>
  )
}

export default function Converter({ symbol, symbols, tickers, euro }) {
  const currency = useCurrency()
  // null: η μονάδα ακολουθεί το νόμισμα που δείχνει όλη η εφαρμογή
  const [units, setUnits] = useState([symbol, null])
  const [typed, setTyped] = useState({ side: 0, text: '1' })
  const [from, to] = units.map((u) => u ?? currency)

  // Πόσο κάνει 1 μονάδα, στο νόμισμα της εφαρμογής
  const priceOf = (unit) => {
    if (unit === currency) return 1
    if (unit === 'EUR') return euro?.price
    return unit === 'USD' ? 1 / euro?.price : tickers[unit]?.price
  }
  const rate = priceOf(from) / priceOf(to)
  const amount = parseAmount(typed.text)
  const other = typed.side ? amount / rate : amount * rate
  const shown = (side) => (typed.side === side ? typed.text : typed.text.trim() === '' ? '' : formatAmount(other, side ? to : from))

  // Αλλάζουν πλευρά και τα ποσά, ώστε τα 100 € να μένουν 100 €
  function swap() {
    setUnits([to, from])
    setTyped(({ side, text }) => ({ side: 1 - side, text }))
  }

  function changeUnit(side, unit) {
    const current = [from, to]
    if (current[1 - side] === unit) swap()
    else setUnits(current.with(side, unit))
  }

  return (
    <section className="panel @container p-4 sm:p-5">
      <h2 className="text-xl font-bold">Μετατροπέας</h2>
      <div className="mt-4 flex flex-col items-center gap-2 @2xl:flex-row @2xl:gap-3 [&>div]:w-full">
        <Side label="που δίνεις" unit={from} symbols={symbols} value={shown(0)} onValue={(text) => setTyped({ side: 0, text })} onUnit={(u) => changeUnit(0, u)} />
        <button type="button" aria-label="Αντιστροφή" title="Αντιστροφή" onClick={swap}
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-fill transition-colors hover:bg-fill-strong">
          <svg viewBox="0 0 24 24" className="size-5 rotate-90 @2xl:rotate-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9h15l-4-4M20 15H5l4 4" /></svg>
        </button>
        <Side label="που παίρνεις" unit={to} symbols={symbols} value={shown(1)} onValue={(text) => setTyped({ side: 1, text })} onUnit={(u) => changeUnit(1, u)} />
      </div>
      <p className="mt-3 text-sm text-muted tabular-nums">
        {typed.text.trim() !== '' && !Number.isFinite(amount) ? 'Γράψε έναν αριθμό, π.χ. 0,5.'
          : `1 ${unitName(from)} = ${CASH[to] ? formatPrice(rate, digitsFor(rate)) : formatAmount(rate, to)} ${unitName(to)}, σε ζωντανή τιμή και χωρίς προμήθειες.`}
      </p>
    </section>
  )
}
