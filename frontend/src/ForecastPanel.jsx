import { useEffect, useState } from 'react'
import { fetchForecast } from './api.js'
import Change from './Change.jsx'
import { formatPercent, formatUsd } from './format.js'

const ALGORITHMS = [['lstm', 'LSTM'], ['gru', 'GRU'], ['rf', 'Random Forest']]

function describeError(error) {
  if (error.details?.includes('models/')) return 'Δεν υπάρχει μοντέλο. Χρειάζεται τουλάχιστον 1 έτος ιστορικού και εκπαίδευση.'
  return 'Η πρόβλεψη απέτυχε'
}

export default function ForecastPanel({ symbol, price, digits, selected, onSelect }) {
  const [results, setResults] = useState({})
  const [request, setRequest] = useState(0)

  useEffect(() => {
    let stopped = false
    ALGORITHMS.forEach(([algo]) => fetchForecast(symbol, algo)
      .then((r) => ({ price: r.predictedPrice, metrics: r.metrics }), (error) => ({ error: describeError(error) }))
      .then((result) => { if (!stopped) setResults((all) => ({ ...all, [algo]: result })) }))
    return () => { stopped = true }
  }, [symbol, request])

  const metrics = Object.values(results).map((r) => r.metrics).filter(Boolean)
  const noEdge = metrics.length > 0 && metrics.every((m) => m.rmse > m.baseline_rmse * 0.99)

  return (
    <section className="rounded-lg border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Πρόβλεψη για το τέλος αυτής της ώρας</h2>
        <button type="button" onClick={() => { setResults({}); onSelect(null); setRequest((n) => n + 1) }}
          className="h-9 cursor-pointer rounded-md border border-line px-3 text-sm hover:bg-page">Νέος υπολογισμός</button>
      </div>
      <div className="relative mt-3 overflow-x-auto">
        <table className="w-full text-right text-sm tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="py-2 pr-4 text-left font-normal">Μοντέλο</th>
              <th className="px-4 font-normal">Πρόβλεψη</th>
              <th className="px-4 font-normal">Από τώρα</th>
              <th className="px-4 font-normal">Μέσο σφάλμα</th>
              <th className="px-4 font-normal">Σωστή κατεύθυνση</th>
              <th className="pl-4 font-normal"><span className="sr-only">Γράφημα</span></th>
            </tr>
          </thead>
          <tbody>
            {ALGORITHMS.map(([algo, label]) => {
              const result = results[algo]
              const shown = selected?.algo === algo
              return (
                <tr key={algo} className="h-12 border-t border-line">
                  <th scope="row" className="pr-4 text-left font-medium whitespace-nowrap">{label}</th>
                  {result?.metrics ? (
                    <>
                      <td className="px-4 font-semibold whitespace-nowrap">{formatUsd(result.price, digits)}</td>
                      <td className="px-4"><Change value={result.price / price - 1} /></td>
                      <td className="px-4 whitespace-nowrap">{formatUsd(result.metrics.rmse, digits)}</td>
                      <td className="px-4">{formatPercent(result.metrics.direction_accuracy)}</td>
                      <td className="pl-4">
                        <button type="button" aria-pressed={shown}
                          onClick={() => onSelect(shown ? null : { algo, label, price: result.price })}
                          className={`h-8 cursor-pointer rounded-md border px-3 text-xs whitespace-nowrap ${shown ? 'border-ink bg-ink text-surface' : 'border-line hover:bg-page'}`}>
                          Στο γράφημα
                        </button>
                      </td>
                    </>
                  ) : <td colSpan="5" className="px-4 text-left text-muted">{result?.error ?? 'Υπολογισμός…'}</td>}
                </tr>
              )
            })}
            {metrics.length > 0 && (
              <tr className="h-12 border-t border-line text-muted">
                <th scope="row" className="pr-4 text-left font-normal whitespace-nowrap">Αν πεις «θα μείνει ίδια»</th>
                <td /><td />
                <td className="px-4 whitespace-nowrap">{formatUsd(metrics[0].baseline_rmse, digits)}</td>
                <td /><td />
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">
        {noEdge && 'Στη δοκιμή, κανένα μοντέλο δεν ήταν ουσιαστικά καλύτερο από το «θα μείνει ίδια». '}
        Πειραματική εκτίμηση, όχι επενδυτική συμβουλή.
      </p>
    </section>
  )
}
