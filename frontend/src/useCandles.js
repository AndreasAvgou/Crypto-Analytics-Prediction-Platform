import { useEffect, useState } from 'react'
import { fetchCandles } from './api.js'

const PARALLEL = 3 // Λίγα αιτήματα μαζί, ώστε να μην καθυστερεί το κεντρικό γράφημα
const EMPTY = {}
const cache = {} // Μόνο στη μνήμη, για να μην αδειάζουν τα μικρά γραφήματα στην αλλαγή σελίδας

// Τα κεριά όλων των νομισμάτων για ένα διάστημα, με ανανέωση κάθε 5 λεπτά αν δεν οριστεί αλλιώς
export function useCandles(symbols, range, refreshMs = 5 * 60 * 1000) {
  const [, redraw] = useState(0)

  useEffect(() => {
    let stopped = false
    function load() {
      const queue = [...symbols]
      async function worker() {
        while (queue.length && !stopped) {
          const s = queue.shift()
          const rows = await fetchCandles(s, range).catch(() => null)
          if (!rows?.length || stopped) continue
          cache[range] = { ...cache[range], [s]: rows }
          redraw((n) => n + 1)
        }
      }
      for (let i = 0; i < PARALLEL; i++) worker()
    }
    load()
    const timer = setInterval(load, refreshMs)
    return () => { stopped = true; clearInterval(timer) }
  }, [symbols, range, refreshMs])

  return cache[range] ?? EMPTY
}
