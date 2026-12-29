import { memo, useEffect, useRef, useState } from 'react'
import { fetchNews } from './api.js'
import { coinName } from './coins.js'
import { formatAgo } from './format.js'
import { toggleSource, useHiddenSources } from './hiddenSources.js'
import { useWhenVisible } from './useWhenVisible.js'

const REFRESH_MS = 15 * 60 * 1000 // Όσο κρατά τα νέα στη μνήμη και το backend
const SHOWN = 8
const PER_SOURCE = 2 // Στην πρώτη οθόνη, για να μη γεμίζει από ένα μέσο

function firstItems(items) {
  const count = {}
  return items.filter(({ source }) => (count[source] = (count[source] ?? 0) + 1) <= PER_SOURCE).slice(0, SHOWN)
}

// Χωρίς symbol δείχνει τα νέα όλης της αγοράς
function News({ symbol }) {
  const section = useRef(null)
  const visible = useWhenVisible(section)
  const hidden = useHiddenSources()
  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  const [all, setAll] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!visible) return undefined
    let stopped = false
    setFailed(false)
    // Αν αποτύχει μια ανανέωση, μένουν τα προηγούμενα
    const load = () => fetchNews(symbol)
      .then((rows) => { if (!stopped) { setItems(rows); setFailed(false) } })
      .catch(() => { if (!stopped) setFailed(true) })
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [symbol, visible, attempt])

  const allowed = items?.filter((n) => !hidden.includes(n.source)) ?? []
  const first = firstItems(allowed)
  const shown = all ? allowed : first

  return (
    <section ref={section} className="panel p-4 sm:p-5">
      <h2 className="text-xl font-bold">{symbol ? `Νέα για ${coinName(symbol)}` : 'Νέα'}</h2>
      {!items && failed ? (
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
          <p>Τα νέα δεν φορτώθηκαν. Δοκίμασε ξανά σε ένα λεπτό.</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl bg-fill px-4 hover:bg-fill-strong">Δοκίμασε ξανά</button>
        </div>
      ) : !items ? <div className="skeleton mt-4 h-96"><span className="sr-only">Φόρτωση…</span></div>
        : !shown.length ? (
          <p className="mt-3 text-sm text-muted">{items.length ? 'Όλα τα νέα είναι από πηγές που έχεις κρύψει.' : `Κανένας ελληνικός τίτλος τις τελευταίες ${symbol ? 30 : 3} ημέρες.`}</p>
        ) : (
          <ul className="mt-3 grid gap-x-10 lg:grid-cols-2">
            {shown.map((n) => (
              <li key={n.link} className="flex flex-col justify-between border-t border-line py-3">
                <a href={n.link} target="_blank" rel="noopener noreferrer" className="font-medium text-pretty underline-offset-4 hover:underline">{n.title}</a>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  <span>{n.source}</span><span aria-hidden="true">·</span><span>{formatAgo(n.time)}</span>
                  <button type="button" onClick={() => toggleSource(n.source)} title={`Να μη φαίνονται νέα από: ${n.source}`} aria-label={`Απόκρυψη πηγής ${n.source}`}
                    className="ml-auto cursor-pointer rounded-lg px-2 py-0.5 hover:bg-fill hover:text-ink">Απόκρυψη</button>
                </p>
              </li>
            ))}
          </ul>
        )}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-2 text-sm text-muted">
        {allowed.length > first.length && (
          <button type="button" onClick={() => setAll(!all)} className="cursor-pointer text-ink underline underline-offset-4">{all ? 'Δείξε λιγότερα' : `Δείξε και τα ${allowed.length}`}</button>
        )}
        {hidden.length > 0 && (
          <details>
            <summary className="cursor-pointer">Κρυμμένες πηγές ({hidden.length})</summary>
            <ul className="mt-2 flex flex-wrap gap-2">
              {hidden.map((source) => (
                <li key={source}><button type="button" onClick={() => toggleSource(source)} className="cursor-pointer rounded-xl bg-fill px-3 py-1.5 text-ink hover:bg-fill-strong">Εμφάνιση: {source}</button></li>
              ))}
            </ul>
          </details>
        )}
        <p>Τίτλοι από τις <a href="https://news.google.com/?hl=el&gl=GR&ceid=GR:el" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Ειδήσεις Google</a></p>
      </div>
    </section>
  )
}

export default memo(News)
