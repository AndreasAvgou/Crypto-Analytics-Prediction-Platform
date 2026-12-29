import { useSyncExternalStore } from 'react'

// Σε ποιο νόμισμα φαίνονται όλα τα ποσά. Η Binance δίνει τιμές σε USDT, που τις δείχνουμε ως δολάρια.
const KEY = 'currency'
const SYMBOLS = { USD: '$', EUR: '€' }
const listeners = new Set()
const read = () => (localStorage.getItem(KEY) === 'EUR' ? 'EUR' : 'USD')

let currency = read()

function update(next) {
  currency = next
  listeners.forEach((listener) => listener())
}

window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) update(read()) })

export function setCurrency(next) {
  localStorage.setItem(KEY, next)
  update(next)
}

export const getCurrency = () => currency
export const currencySymbol = () => SYMBOLS[currency]
export const useCurrency = () => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
  getCurrency,
)
