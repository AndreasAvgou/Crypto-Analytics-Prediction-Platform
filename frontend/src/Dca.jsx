import { useEffect, useMemo, useState } from 'react'
import { fetchHistory } from './api.js'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import { coinAccent, coinName, ticker } from './coins.js'
import { FREQUENCIES, simulateDca } from './dca.js'
import DcaChart from './DcaChart.jsx'
import { formatDate, formatMoney, formatPercent, formatPrice, formatUsd } from './format.js'
import RollingNumber from './RollingNumber.jsx'
import Segmented from './Segmented.jsx'

const YEARS = [1, 2, 3, 5]
const DEFAULTS = { amount: '50', frequency: 'month', years: 3, date: '', fee: '0,1' }

const isoDate = (seconds) => new Date(seconds * 1000).toISOString().slice(0, 10)

function yearsAgo(years) {
  const date = new Date()
  return Date.UTC(date.getFullYear() - years, date.getMonth(), date.getDate()) / 1000
}

function savedSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('dca')) }
  } catch {
    return DEFAULTS
  }
}

function Field({ label, children }) {
  return <label className="block text-sm"><span className="mb-1.5 block text-muted">{label}</span>{children}</label>
}

const INPUT = 'h-11 w-full rounded-xl bg-fill px-4 text-base tabular-nums'

function Stat({ label, children, note }) {
  return (
    <div className="panel p-4 sm:p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{children}</dd>
      {note && <dd className="mt-1 text-sm text-muted">{note}</dd>}
    </div>
  )
}

function Results({ result, symbol, price, theme }) {
  const value = result.coins * price
  const gain = value - result.invested
  const lump = result.lumpCoins * price
  const change = value / result.invested - 1
  return (
    <>
      <section className="px-1">
        <p className="text-muted">Σήμερα θα είχες</p>
        <p className="flex flex-wrap items-end gap-x-5 gap-y-2">
          <span className="text-5xl font-semibold tracking-[-0.045em] sm:text-7xl"><RollingNumber text={formatUsd(value, 2)} /></span>
          <span className="mb-2 rounded-xl bg-fill px-3 py-1.5 text-lg font-semibold"><Change value={change} /></span>
        </p>
        <p className="mt-2 text-lg">
          Έβαλες <span className="font-semibold tabular-nums">{formatMoney(result.invested)}</span> σε {result.purchases.length} {result.purchases.length === 1 ? 'αγορά' : 'αγορές'}
          {' '}και {gain >= 0 ? 'κέρδισες' : 'έχασες'} <span className="font-semibold tabular-nums">{formatUsd(Math.abs(gain), 2)}</span>.
        </p>
      </section>
      <section className="panel p-4 sm:p-5"><DcaChart result={result} price={price} theme={theme} accent={coinAccent(symbol, theme)} /></section>
      <dl className="grid gap-5 sm:grid-cols-2 @4xl:grid-cols-3">
        <Stat label="Μέση τιμή αγοράς" note={`Τώρα έχει ${formatUsd(price)}. Κάτω από τη μέση τιμή είσαι σε ζημιά.`}>{formatUsd(result.averagePrice)}</Stat>
        <Stat label="Νομίσματα που μάζεψες" note={`Στην πρώτη αγορά η τιμή ήταν ${formatUsd(result.purchases[0].price)}.`}>{formatPrice(result.coins, result.coins >= 1000 ? 0 : result.coins >= 1 ? 4 : 6)} {ticker(symbol)}</Stat>
        <Stat label="Αν τα έβαζες όλα μαζί στην αρχή" note={Math.abs(lump - value) < 0.01 ? 'Ίδιο αποτέλεσμα.' : `${formatMoney(Math.abs(lump - value))} ${lump > value ? 'περισσότερα' : 'λιγότερα'} από το DCA, αλλά έπρεπε να έχεις όλο το ποσό από την πρώτη μέρα.`}>{formatUsd(lump, 2)}</Stat>
        <Stat label="Χειρότερη στιγμή" note={result.worst.change < 0 ? `Στις ${formatDate(result.worst.time)} ήσουν ${formatMoney(-result.worst.loss)} κάτω.` : 'Δεν βρέθηκες ποτέ σε ζημιά.'}><Change value={result.worst.change} /></Stat>
        <Stat label="Ημέρες σε ζημιά" note="Πόσο συχνά άξιζαν λιγότερα από όσα είχες βάλει.">{formatPercent(result.lossShare)}</Stat>
      </dl>
      <details className="panel p-4 text-sm sm:p-5">
        <summary className="cursor-pointer font-medium">Όλες οι αγορές ({result.purchases.length})</summary>
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full text-right tabular-nums">
            <thead className="sticky top-0 bg-surface text-muted">
              <tr><th className="py-2 text-left font-normal">Ημερομηνία</th>{['Τιμή', 'Αγόρασες', 'Σύνολο που έβαλες', 'Άξιζαν τότε'].map((h) => <th key={h} className="pl-4 font-normal">{h}</th>)}</tr>
            </thead>
            <tbody>
              {result.purchases.toReversed().map((p) => (
                <tr key={p.invested} className="border-t border-line">
                  <td className="py-2 text-left whitespace-nowrap">{formatDate(p.time)}</td>
                  <td className="pl-4 whitespace-nowrap">{formatUsd(p.price)}</td>
                  <td className="pl-4 whitespace-nowrap">{formatPrice(p.bought, p.bought >= 1000 ? 0 : p.bought >= 1 ? 4 : 6)}</td>
                  <td className="pl-4 whitespace-nowrap">{formatMoney(p.invested)}</td>
                  <td className="pl-4 whitespace-nowrap">{formatMoney(p.coins * p.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

export default function Dca({ symbols, symbol, live, theme, onSelect }) {
  const [settings, setSettings] = useState(savedSettings)
  const [{ history, failed }, setData] = useState({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let stopped = false
    setData({})
    fetchHistory(symbol)
      .then((rows) => { if (!stopped) setData({ history: rows }) })
      .catch(() => { if (!stopped) setData({ failed: true }) })
    return () => { stopped = true }
  }, [symbol, attempt])

  function change(next) {
    const all = { ...settings, ...next }
    localStorage.setItem('dca', JSON.stringify(all))
    setSettings(all)
  }

  // Δεκτό και το κόμμα ως υποδιαστολή
  const number = (text) => Number(String(text).replace(',', '.'))
  const amount = number(settings.amount)
  const fee = number(settings.fee || 0) / 100
  const picked = settings.date ? Date.parse(settings.date) / 1000 : settings.years ? yearsAgo(settings.years) : 0
  const listed = history?.[0]?.time
  const start = listed === undefined ? picked : Math.max(picked, listed)
  const problem = !(amount > 0) ? 'Γράψε ένα ποσό μεγαλύτερο από το μηδέν.'
    : !(fee >= 0 && fee < 1) ? 'Η προμήθεια πρέπει να είναι από 0 έως 99%.'
      : !Number.isFinite(picked) ? 'Διάλεξε ημερομηνία έναρξης.' : null

  const result = useMemo(
    () => (history?.length && !problem ? simulateDca(history, { amount, frequency: settings.frequency, start, fee }) : null),
    [history, problem, amount, settings.frequency, start, fee],
  )
  const price = live?.price ?? history?.at(-1)?.close

  return (
    <main className="rise grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] 2xl:grid-cols-[23rem_minmax(0,1fr)]">
      <section className="panel space-y-5 p-5 lg:sticky lg:top-5">
        <div className="flex items-center gap-3">
          <CoinLogo symbol={symbol} size={48} className="hero-logo" />
          <div><h2 className="text-2xl leading-tight font-semibold">Υπολογισμός DCA</h2><p className="text-sm text-muted">Σταθερό ποσό, σε τακτά διαστήματα</p></div>
        </div>
        <Field label="Νόμισμα">
          <select value={symbol} onChange={(e) => onSelect(e.target.value)} className={`${INPUT} cursor-pointer`}>
            {symbols.map((s) => <option key={s} value={s}>{coinName(s)} ({ticker(s)})</option>)}
          </select>
        </Field>
        <Field label="Ποσό κάθε φορά ($)">
          <input type="text" inputMode="decimal" value={settings.amount} onChange={(e) => change({ amount: e.target.value })} className={INPUT} />
        </Field>
        <Field label="Πόσο συχνά">
          <select value={settings.frequency} onChange={(e) => change({ frequency: e.target.value })} className={`${INPUT} cursor-pointer`}>
            {FREQUENCIES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </Field>
        <div className="text-sm">
          <p className="mb-1.5 text-muted">Ξεκινώντας πριν από</p>
          <Segmented label="Έναρξη" value={settings.date ? null : settings.years} onChange={(years) => change({ years, date: '' })}
            options={[...YEARS.map((y) => [y, `${y}Ε`, y === 1 ? '1 έτος' : `${y} έτη`]), [0, 'Όλο', 'Από την πρώτη μέρα στη Binance']]} />
          <input type="date" aria-label="Ημερομηνία έναρξης" value={settings.date || (history ? isoDate(start) : '')} min={listed && isoDate(listed)} max={isoDate(Date.now() / 1000)}
            onChange={(e) => change({ date: e.target.value })} className={`${INPUT} mt-2`} />
        </div>
        <Field label="Προμήθεια αγοράς (%)">
          <input type="text" inputMode="decimal" value={settings.fee} onChange={(e) => change({ fee: e.target.value })} className={INPUT} />
        </Field>
        {listed !== undefined && picked < listed && picked > 0 && (
          <p className="text-sm text-muted">Το {coinName(symbol)} υπάρχει στη Binance από {formatDate(listed)}, οπότε ο υπολογισμός ξεκινά από τότε.</p>
        )}
      </section>

      <div className="@container min-w-0 space-y-6">
        {problem ? <p className="panel p-6">{problem}</p>
          : failed ? (
            <div className="panel flex flex-wrap items-center gap-4 p-6">
              <p>Δεν φορτώθηκε το ιστορικό τιμών.</p>
              <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl bg-fill px-4 text-sm hover:bg-fill-strong">Δοκίμασε ξανά</button>
            </div>
          )
            : !history ? <><div className="skeleton h-32" /><div className="skeleton h-[28rem]"><span className="sr-only">Φόρτωση…</span></div></>
              : result ? <Results result={result} symbol={symbol} price={price} theme={theme} />
                : <p className="panel p-6">Δεν υπάρχουν τιμές από αυτή την ημερομηνία. Διάλεξε παλαιότερη.</p>}
        <p className="px-1 text-sm text-muted">
          Κάθε αγορά υπολογίζεται στην τιμή κλεισίματος της ημέρας, χωρίς φόρους. Δείχνει τι έγινε, όχι τι θα γίνει. Και κάτι που ξεγελά:
          τα νομίσματα της λίστας είναι όσα ξεχωρίζουν σήμερα, οπότε τα αποτελέσματα βγαίνουν καλύτερα απ’ ό,τι αν διάλεγες τότε.
        </p>
      </div>
    </main>
  )
}
