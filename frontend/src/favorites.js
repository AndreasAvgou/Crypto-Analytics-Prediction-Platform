import { useSyncExternalStore } from 'react'

// Τα αγαπημένα μένουν μόνο στον browser, με τη σειρά που μπήκαν
const KEY = 'favorites'
const listeners = new Set()

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(saved)) return saved
  } catch { /* Κατεστραμμένη ρύθμιση: ξεκινά κενή */ }
  return []
}

let favorites = read()

function update(next) {
  favorites = next
  listeners.forEach((listener) => listener())
}

// Αλλαγή από άλλο παράθυρο της εφαρμογής
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) update(read()) })

export function toggleFavorite(symbol) {
  const next = favorites.includes(symbol) ? favorites.filter((s) => s !== symbol) : [...favorites, symbol]
  localStorage.setItem(KEY, JSON.stringify(next))
  update(next)
}

export const useFavorites = () => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
  () => favorites,
)
