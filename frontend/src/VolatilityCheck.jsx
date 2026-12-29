import { createChart } from 'lightweight-charts'
import { useEffect, useRef, useState } from 'react'
import { fetchPastVolatility } from './api.js'
import { chartOptions, cssColor } from './chartOptions.js'
import { DayLimitsSeries } from './dayLimitsSeries.js'
import { formatCash, formatDate, formatPercent, formatPrice } from './format.js'

const TARGET = 0.8 // Ίδιο με το TARGET στο ml-service/train_volatility.py
const MIN_DAYS = 20

const above = (d) => d.reachedHigh > d.high
const below = (d) => d.reachedLow < d.low
const outcome = (d) => (d.inside ? 'Έμεινε μέσα' : above(d) && below(d) ? 'Βγήκε και πάνω και κάτω' : above(d) ? 'Βγήκε πάνω' : 'Βγήκε κάτω')
// Πόσο πέρα από το όριο έφτασε, σε ποσοστό της τιμής
const excess = (d) => Math.max(d.reachedHigh - d.high, d.low - d.reachedLow) / d.price

function Chart({ days, digits, theme, accent }) {
  const container = useRef(null)
  const [hoveredTime, setHoveredTime] = useState(null)

  useEffect(() => {
    const chart = createChart(container.current, chartOptions(true))
    const series = chart.addCustomSeries(new DayLimitsSeries(), {
      limits: `${accent}40`, inside: cssColor('--muted'), outside: cssColor('--critical'), priceLineVisible: false, lastValueVisible: false,
      priceFormat: { type: 'custom', minMove: 10 ** -digits, formatter: (v) => formatPrice(v, digits) },
    })
    series.setData(days)
    chart.timeScale().fitContent()
    chart.subscribeCrosshairMove(({ time }) => setHoveredTime(time ?? null))
    return () => { setHoveredTime(null); chart.remove() }
  }, [days, digits, theme, accent])

  const day = days.find((d) => d.time === hoveredTime)
  return (
    <div className="mt-5">
      <p className="mb-2 flex min-h-5 flex-wrap gap-x-5 gap-y-1 text-sm text-muted tabular-nums">
        {day ? (
          <>
            <span>{formatDate(day.time)}</span>
            <span className="font-semibold text-ink">{outcome(day)}</span>
            <span>Όρια <span className="text-ink">{formatCash(day.low, digits)} έως {formatCash(day.high, digits)}</span></span>
            <span>Κινήθηκε <span className="text-ink">{formatCash(day.reachedLow, digits)} έως {formatCash(day.reachedHigh, digits)}</span></span>
          </>
        ) : [['Όρια της πρόβλεψης', `${accent}66`, 'w-4'], ['Κίνηση της ημέρας, μέσα', 'var(--muted)', 'w-1.5'], ['Κίνηση της ημέρας, έξω', 'var(--critical)', 'w-2']].map(([label, background, width]) => (
          <span key={label} className="inline-flex items-center gap-2"><span aria-hidden="true" className={`h-3.5 rounded-xs ${width}`} style={{ background }} />{label}</span>
        ))}
      </p>
      <div ref={container} className="h-72 sm:h-80" />
    </div>
  )
}

// Με τόσο λίγες ημέρες, μια διαφορά έως δύο τυπικές αποκλίσεις μπορεί να είναι τυχαία
function verdict(inside, total) {
  const margin = 2 * Math.sqrt(TARGET * (1 - TARGET) * total)
  if (inside < TARGET * total - margin) return 'Λιγότερο από τον στόχο: σε αυτό το νόμισμα, μην εμπιστεύεσαι πολύ τα όρια.'
  if (inside > TARGET * total + margin) return 'Περισσότερο από τον στόχο: σε αυτό το νόμισμα, τα όρια βγαίνουν πιο φαρδιά από όσο χρειάζεται.'
  return 'Κοντά στον στόχο, που είναι 8 στις 10.'
}

export default function VolatilityCheck({ symbol, digits, theme, accent }) {
  const [{ days, failed }, setState] = useState({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let stopped = false
    setState({})
    fetchPastVolatility(symbol)
      .then((rows) => { if (!stopped) setState({ days: rows }) })
      .catch(() => { if (!stopped) setState({ failed: true }) })
    return () => { stopped = true }
  }, [symbol, attempt])

  const missed = days?.filter((d) => !d.inside).toReversed() ?? []
  const inside = (days?.length ?? 0) - missed.length

  return (
    <section className="panel p-4 sm:p-5">
      <h2 className="text-xl font-bold">Ίσχυσαν τα όρια;</h2>
      {failed ? (
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
          <p>Ο έλεγχος δεν φορτώθηκε.</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl bg-fill px-4 hover:bg-fill-strong">Δοκίμασε ξανά</button>
        </div>
      ) : !days ? <div className="skeleton mt-4 h-96"><span className="sr-only">Υπολογισμός…</span></div>
        : days.length < MIN_DAYS ? <p className="mt-3 text-sm text-muted">Δεν υπάρχει ακόμη αρκετό ιστορικό για έλεγχο.</p> : (
          <>
            <p className="mt-3 text-3xl font-semibold tracking-[-0.02em] tabular-nums">{inside} από τις {days.length} ημέρες <span className="text-lg font-normal tracking-normal text-muted">({formatPercent(inside / days.length)})</span></p>
            <p className="mt-1 text-muted">
              η τιμή έμεινε μέσα στα όρια για όλο το 24ωρο. {verdict(inside, days.length)}
              {missed.length > 0 && ` Βγήκε προς τα πάνω ${missed.filter(above).length} και προς τα κάτω ${missed.filter(below).length}.`}
            </p>
            <Chart days={days} digits={digits} theme={theme} accent={accent} />
            {missed.length > 0 && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-muted">Οι ημέρες που βγήκε ({missed.length})</summary>
                <div className="relative mt-3 max-h-72 overflow-auto">
                  <table className="w-full text-right tabular-nums">
                    <thead className="sticky top-0 bg-surface text-muted">
                      <tr><th className="py-2 text-left font-normal">Ημέρα</th>{['Αποτέλεσμα', 'Πέρα από το όριο', 'Όρια', 'Κινήθηκε'].map((h, i) => <th key={h} className={`pl-4 font-normal ${i > 1 ? 'hidden sm:table-cell' : ''}`}>{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {missed.map((d) => (
                        <tr key={d.time} className="border-t border-line">
                          <td className="py-2 text-left whitespace-nowrap">{formatDate(d.time)}</td>
                          <td className="pl-4">{outcome(d)}</td>
                          <td className="pl-4 whitespace-nowrap">{formatPercent(excess(d))}</td>
                          <td className="hidden pl-4 whitespace-nowrap sm:table-cell">{formatPrice(d.low, digits)} – {formatPrice(d.high, digits)}</td>
                          <td className="hidden pl-4 whitespace-nowrap sm:table-cell">{formatPrice(d.reachedLow, digits)} – {formatPrice(d.reachedHigh, digits)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
            <p className="mt-4 text-sm text-muted">
              Κάθε ημέρα αρχίζει τα μεσάνυχτα UTC. Τα όρια τα βγάζει μοντέλο που εκπαιδεύτηκε μόνο με παλαιότερες τιμές, οπότε δεν ήξερε τι θα ακολουθήσει.
            </p>
          </>
        )}
    </section>
  )
}
