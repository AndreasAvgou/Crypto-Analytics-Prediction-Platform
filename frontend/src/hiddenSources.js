import { useSyncExternalStore } from 'react'

// Μέσα που δεν θέλει να βλέπει ο χρήστης στα νέα. Μένουν μόνο στον browser.
const KEY = 'hiddenSources'
const listeners = new Set()

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(saved)) return saved
  } catch { /* Κατεστραμμένη ρύθμιση: ξεκινά κενή */ }
  return []
}

let hidden = read()

function update(next) {
  hidden = next
  listeners.forEach((listener) => listener())
}

window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) update(read()) })

export function toggleSource(source) {
  const next = hidden.includes(source) ? hidden.filter((s) => s !== source) : [...hidden, source]
  localStorage.setItem(KEY, JSON.stringify(next))
  update(next)
}

export const useHiddenSources = () => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
  () => hidden,
)
