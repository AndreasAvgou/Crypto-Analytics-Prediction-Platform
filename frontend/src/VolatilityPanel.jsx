import { useEffect, useState } from 'react'
import { fetchVolatility } from './api.js'
import { coinName } from './coins.js'
import { formatChangeShort, formatDateTime, formatPercent, formatCash } from './format.js'

const REFRESH_MS = 10 * 60 * 1000 // Αλλάζει μία φορά την ώρα, όταν κλείνει νέο ωριαίο κερί
export const LEVELS = ['Πολύ πιο ήρεμα από το συνηθισμένο', 'Πιο ήρεμα από το συνηθισμένο', 'Όπως συνήθως', 'Πιο έντονα από το συνηθισμένο', 'Πολύ πιο έντονα από το συνηθισμένο']

function describeError(error) {
  if (error.details?.includes('volatility.json')) return 'Δεν υπάρχει μοντέλο. Χρειάζεται εκπαίδευση με το train_volatility.py.'
  if (error.details?.includes('720')) return 'Χρειάζονται τουλάχιστον 30 ημέρες ιστορικού.'
  return 'Η πρόβλεψη απέτυχε. Θα γίνει νέα προσπάθεια σε λίγο.'
}

export const levelStep = (level) => Math.min(LEVELS.length - 1, Math.floor(level * LEVELS.length))

export function LevelBars({ step, className }) {
  return (
    <div className={`flex gap-1 ${className}`} aria-hidden="true">
      {LEVELS.map((label, i) => <span key={label} className={`grow rounded-full ${i <= step ? 'bg-accent' : 'bg-fill-strong'}`} />)}
    </div>
  )
}

function LevelMeter({ symbol, level }) {
  const step = levelStep(level)
  return (
    <div>
      <LevelBars step={step} className="h-3 max-w-xs" />
      <p className="mt-2.5"><span className="font-semibold">{LEVELS[step]}</span> <span className="text-muted">για το {coinName(symbol)}, με βάση το ιστορικό του έως έναν χρόνο πίσω.</span></p>
    </div>
  )
}

export default function VolatilityPanel({ symbol, price, digits, shown, onToggle }) {
  const [{ result, error }, setState] = useState({})

  useEffect(() => {
    let stopped = false
    const load = () => fetchVolatility(symbol)
      .then((r) => { if (!stopped) setState({ result: r }) })
      // Αν αποτύχει μια ανανέωση, μένει η προηγούμενη πρόβλεψη, που γράφει ως πότε ισχύει
      .catch((e) => { if (!stopped) setState((s) => (s.result ? s : { error: describeError(e) })) })
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [symbol])

  // Αν ήρθε νέα πρόβλεψη ενώ τα όρια φαίνονται στο γράφημα, αλλάζουν κι εκεί
  useEffect(() => {
    if (shown && result) onToggle({ low: result.low, high: result.high })
  }, [result])

  const position = result ? ((price - result.low) / (result.high - result.low)) * 100 : 50
  const outside = result && price && (price < result.low || price > result.high)

  return (
    <section className="panel @container p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Πόσο θα κινηθεί στις επόμενες 24 ώρες</h2>
        {result && (
          <button type="button" aria-pressed={shown} onClick={() => onToggle(shown ? null : { low: result.low, high: result.high })}
            className={`h-10 cursor-pointer rounded-xl px-4 text-sm ${shown ? 'bg-ink text-page' : 'bg-fill hover:bg-fill-strong'}`}>Στο γράφημα</button>
        )}
      </div>
      {!result ? <p className="py-6 text-sm text-muted">{error ?? 'Υπολογισμός…'}</p> : (
        <>
          <div className="mt-5 grid items-end gap-x-10 gap-y-6 text-sm @2xl:grid-cols-[1.3fr_1fr]">
            <div className="tabular-nums">
              <div className="flex justify-between gap-4">
                {[['Κάτω όριο', result.low], ['Πάνω όριο', result.high]].map(([label, value], i) => (
                  <p key={label} className={i ? 'text-right' : ''}>
                    <span className="text-muted">{label}</span>
                    <span className="block text-xl leading-tight font-semibold whitespace-nowrap @md:text-2xl @2xl:text-3xl">{formatCash(value, digits)}</span>
                    <span className="text-muted">{formatChangeShort(value / result.price - 1)}</span>
                  </p>
                ))}
              </div>
              <div className="relative mt-4 h-2 rounded-full bg-linear-to-r from-accent/15 via-accent to-accent/15">
                <div className="absolute top-1/2 h-5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-surface transition-[left] duration-500"
                  style={{ left: `${Math.min(100, Math.max(0, position))}%` }} />
              </div>
              <p className="mt-2.5 text-muted">{outside ? 'Η τιμή έχει ήδη βγει από τα όρια.' : 'Η γραμμή δείχνει πού είναι τώρα η τιμή.'}</p>
            </div>
            {result.level !== null && <LevelMeter symbol={symbol} level={result.level} />}
          </div>
          <p className="mt-5 text-sm text-muted">
            Ισχύει έως {formatDateTime(result.end)}. Στη δοκιμή των τελευταίων {result.metrics.test_days} ημερών, η τιμή έμεινε μέσα στα
            όρια για όλο το 24ωρο στο {formatPercent(result.coverage ?? result.metrics.coverage)} των
            περιπτώσεων{result.coverage === null && ', σε όλα τα νομίσματα μαζί, γιατί αυτό έχει λίγο ιστορικό'}. Δεν δείχνει αν θα ανέβει ή θα πέσει.
          </p>
        </>
      )}
    </section>
  )
}
