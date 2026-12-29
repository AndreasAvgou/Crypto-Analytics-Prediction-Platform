import { useEffect, useMemo, useState } from 'react'
import { fetchCandles } from './api.js'
import Change from './Change.jsx'
import CoinLogo from './CoinLogo.jsx'
import CoinOptions from './CoinOptions.jsx'
import { coinAccent, coinName, ticker } from './coins.js'
import { currencySymbol, useCurrency } from './currency.js'
import { dailyVolatility, forecastDca, FREQUENCIES, HORIZONS } from './dca.js'
import DcaChart from './DcaChart.jsx'
import { formatMoney, formatPercent, formatRounded, formatCash } from './format.js'
import Segmented from './Segmented.jsx'

const DEFAULTS = { amount: '50', frequency: 'month', months: 12, fee: '0,1' }
const MIN_DAYS = 30
const YEAR_DAYS = 365
const SCENARIOS = [2, 1.5, 1, 0.75, 0.5] // Τελική τιμή ως προς τη σημερινή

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
      <dd className="mt-1 text-sm text-muted">{note}</dd>
    </div>
  )
}

function Results({ forecast, horizon, amount, symbol, price, theme }) {
  const money = (units) => formatRounded(units * amount)
  const { final, lump, invested } = forecast
  const points = useMemo(
    () => forecast.points.map((p) => ({ time: p.time, invested: p.invested * amount, low: p.low * amount, mid: p.mid * amount, high: p.high * amount })),
    [forecast, amount],
  )
  return (
    <>
      <section className="px-1">
        <p className="text-muted">Σε {horizon.label}, 8 στις 10 φορές θα έχεις από</p>
        <p className="text-4xl leading-tight font-semibold tracking-[-0.035em] tabular-nums sm:text-6xl">
          <span className="whitespace-nowrap">{money(final.low)}</span> <span className="text-2xl font-normal tracking-normal text-muted sm:text-3xl">έως</span> <span className="whitespace-nowrap">{money(final.high)}</span>
        </p>
        <p className="mt-2 text-lg">
          Θα έχεις βάλει <span className="font-semibold tabular-nums">{formatMoney(invested * amount)}</span> σε {invested} αγορές.
        </p>
      </section>
      <section className="panel p-4 sm:p-5"><DcaChart points={points} theme={theme} accent={coinAccent(symbol, theme)} /></section>
      <dl className="grid gap-5 sm:grid-cols-2 @4xl:grid-cols-3">
        <Stat label="Μεσαία περίπτωση" note="Τις μισές φορές θα έχεις περισσότερα και τις άλλες μισές λιγότερα.">{money(final.mid)}</Stat>
        <Stat label="Αν πάει άσχημα" note="1 στις 10 φορές η ζημιά θα είναι μεγαλύτερη από αυτήν."><Change value={final.low / invested - 1} /> <span className="text-base font-normal text-muted">{money(final.low - invested)}</span></Stat>
        <Stat label="Αν πάει καλά" note="1 στις 10 φορές το κέρδος θα είναι μεγαλύτερο από αυτό."><Change value={final.high / invested - 1} /> <span className="text-base font-normal text-muted">+{money(final.high - invested)}</span></Stat>
        <Stat label="Πιθανότητα κέρδους" note={`Σχεδόν κορώνα ή γράμματα. Σε παλιές περιόδους με ίδια διάρκεια, κέρδος βγήκε στο ${formatPercent(horizon.profit)}.`}>περίπου {Math.round(forecast.profit * 100)}%</Stat>
        <Stat label="Αν τα βάλεις όλα μαζί σήμερα" note="Τα ίδια χρήματα, 8 στις 10 φορές. Μεγαλύτερο ρίσκο και προς τις δύο πλευρές.">{money(lump.low)} έως {money(lump.high)}</Stat>
        <Stat label="DCA ή όλα μαζί;" note="Τόσο συχνά το DCA θα σου αφήσει περισσότερα από το να τα βάλεις όλα σήμερα.">{Math.round(forecast.beatsLump * 100)}%</Stat>
      </dl>
      <section className="panel p-4 sm:p-5">
        <h3 className="text-xl font-bold">Κι αν η τιμή φτάσει εκεί που πιστεύεις;</h3>
        <p className="mt-1 text-sm text-muted">Πόσα θα έχεις σε {horizon.label}, αν η τιμή πάει εκεί σταδιακά.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-right text-sm tabular-nums sm:text-base">
            <thead className="text-sm text-muted">
              <tr><th className="py-2 text-left font-normal">Τιμή {ticker(symbol)}</th>{['Μεταβολή', 'Θα έχεις', 'Κέρδος'].map((h) => <th key={h} className="pl-2 font-normal whitespace-nowrap sm:pl-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {SCENARIOS.map((ratio) => {
                const value = forecast.valueAt(ratio)
                return (
                  <tr key={ratio} className="border-t border-line">
                    <td className="py-2.5 text-left whitespace-nowrap">{formatCash(price * ratio)}</td>
                    <td className="pl-2 sm:pl-3 whitespace-nowrap text-muted">{ratio === 1 ? 'ίδια' : `${ratio > 1 ? '+' : '-'}${Math.abs(ratio - 1) * 100}%`}</td>
                    <td className="pl-2 sm:pl-3 font-semibold whitespace-nowrap">{money(value)}</td>
                    <td className="pl-2 sm:pl-3 whitespace-nowrap"><Change value={value / invested - 1} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

export default function Dca({ symbols, symbol, live, theme, onSelect }) {
  const [settings, setSettings] = useState(savedSettings)
  const [{ closes, failed }, setData] = useState({})
  const currency = useCurrency()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let stopped = false
    setData({})
    fetchCandles(symbol, 'YEAR', 1)
      // Χωρίς τη σημερινή μέρα, που δεν έχει κλείσει
      .then((rows) => { if (!stopped) setData({ closes: rows.slice(0, -1).map((c) => c.close) }) })
      .catch(() => { if (!stopped) setData({ failed: true }) })
    return () => { stopped = true }
  }, [symbol, attempt, currency])

  function change(next) {
    const all = { ...settings, ...next }
    localStorage.setItem('dca', JSON.stringify(all))
    setSettings(all)
  }

  // Δεκτό και το κόμμα ως υποδιαστολή
  const number = (text) => Number(String(text).replace(',', '.'))
  const amount = number(settings.amount)
  const fee = number(settings.fee || 0) / 100
  const horizon = HORIZONS.find((h) => h.months === settings.months) ?? HORIZONS[1]
  const problem = !(amount > 0 && Number.isFinite(amount)) ? 'Γράψε ένα ποσό μεγαλύτερο από το μηδέν.'
    : !(fee >= 0 && fee < 1) ? 'Η προμήθεια πρέπει να είναι από 0 έως 99%.'
      : closes && closes.length < MIN_DAYS ? `Χρειάζονται τουλάχιστον ${MIN_DAYS} ημέρες ιστορικού.` : null

  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 1000
  const forecast = useMemo(
    () => (closes && !problem ? forecastDca({ volatility: dailyVolatility(closes), frequency: settings.frequency, months: horizon.months, start: today, fee }) : null),
    [closes, problem, settings.frequency, horizon, today, fee],
  )

  return (
    <main className="rise grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] 2xl:grid-cols-[23rem_minmax(0,1fr)]">
      <section className="panel space-y-5 p-5 lg:sticky lg:top-5">
        <div className="flex items-center gap-3">
          <CoinLogo symbol={symbol} size={48} className="hero-logo" />
          <div><h2 className="text-2xl leading-tight font-semibold">Πρόβλεψη DCA</h2><p className="text-sm text-muted">Σταθερό ποσό, σε τακτά διαστήματα, από σήμερα</p></div>
        </div>
        <Field label="Νόμισμα">
          <select value={symbol} onChange={(e) => onSelect(e.target.value)} className={`${INPUT} cursor-pointer`}>
            <CoinOptions symbols={symbols} />
          </select>
        </Field>
        <Field label={`Ποσό κάθε φορά (${currencySymbol()})`}>
          <input type="text" inputMode="decimal" value={settings.amount} onChange={(e) => change({ amount: e.target.value })} className={INPUT} />
        </Field>
        <Field label="Πόσο συχνά">
          <select value={settings.frequency} onChange={(e) => change({ frequency: e.target.value })} className={`${INPUT} cursor-pointer`}>
            {FREQUENCIES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </Field>
        <div className="text-sm">
          <p className="mb-1.5 text-muted">Για πόσο καιρό</p>
          <Segmented label="Διάρκεια" value={horizon.months} onChange={(months) => change({ months })} options={HORIZONS.map((h) => [h.months, h.short, h.label])} />
        </div>
        <Field label="Προμήθεια αγοράς (%)">
          <input type="text" inputMode="decimal" value={settings.fee} onChange={(e) => change({ fee: e.target.value })} className={INPUT} />
        </Field>
        {closes && closes.length < YEAR_DAYS && (
          <p className="text-sm text-muted">Το {coinName(symbol)} έχει μόνο {closes.length} ημέρες ιστορικού, οπότε τα όρια είναι λιγότερο σίγουρα.</p>
        )}
      </section>

      <div className="@container min-w-0 space-y-6">
        {problem ? <p className="panel p-6">{problem}</p>
          : failed ? (
            <div className="panel flex flex-wrap items-center gap-4 p-6">
              <p>Δεν φορτώθηκαν οι τιμές.</p>
              <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl bg-fill px-4 text-sm hover:bg-fill-strong">Δοκίμασε ξανά</button>
            </div>
          )
            : !forecast ? <><div className="skeleton h-32" /><div className="skeleton h-[28rem]"><span className="sr-only">Φόρτωση…</span></div></>
              : <Results forecast={forecast} horizon={horizon} amount={amount} symbol={symbol} price={live?.price ?? closes.at(-1)} theme={theme} />}
        <p className="px-1 text-sm text-muted">
          Τα όρια βγαίνουν από το πόσο έντονα κινήθηκε το νόμισμα τον τελευταίο χρόνο. Δεν προβλέπουν αν θα ανέβει ή θα πέσει, γιατί αυτό κανένα
          μοντέλο που δοκιμάσαμε δεν το βρίσκει. Στη δοκιμή σε παλιές τιμές, σε δολάρια, η αξία μετά από {horizon.label} έπεσε μέσα στα όρια
          στο {formatPercent(horizon.coverage)} των περιπτώσεων, αλλά πολύ πιο σπάνια όταν ακολούθησε μεγάλη άνοδος, όπως το 2020-21. Οι φόροι δεν υπολογίζονται.
        </p>
      </div>
    </main>
  )
}
