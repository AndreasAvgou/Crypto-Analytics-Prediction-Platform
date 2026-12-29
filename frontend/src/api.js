import { newsNames } from './coins.js'
import { getCurrency } from './currency.js'

async function getJson(url) {
  const res = await fetch(url)
  const body = await res.json().catch(() => null)
  if (!res.ok || body === null) {
    throw Object.assign(new Error(`HTTP ${res.status}`), { details: body?.details ?? '' })
  }
  return body
}

export const fetchSymbols = () => getJson('/api/v1/market/symbols')
export const fetchSentiment = () => getJson('/api/v1/insight/sentiment')
export const fetchNews = (symbol) => getJson(symbol ? `/api/v1/insight/news/${symbol}?${new URLSearchParams(newsNames(symbol).map((n) => ['names', n]))}` : '/api/v1/insight/news')

const getCandles = (symbol, range, warmup) => getJson(`/api/v1/market/candles/${symbol}?range=${range}&warmup=${warmup}`)

// Η ισοτιμία του ευρώ για τα ίδια διαστήματα. Μένει λίγο στη μνήμη, γιατί τη χρειάζονται και τα 50 νομίσματα μαζί.
const EURO = 'EURUSDT'
const EURO_TTL_MS = 30 * 1000
const euroRequests = {}

function euroCandles(range, warmup) {
  const key = `${range} ${warmup}`
  const known = euroRequests[key]
  if (known && Date.now() - known.at < EURO_TTL_MS) return known.rows
  const rows = getCandles(EURO, range, warmup)
  euroRequests[key] = { at: Date.now(), rows }
  rows.catch(() => { if (euroRequests[key]?.rows === rows) delete euroRequests[key] })
  return rows
}

// Κάθε κερί με την ισοτιμία της δικής του ώρας, ώστε να βγαίνουν σωστά και τα ποσοστά σε ευρώ
export function toEuro(candles, euro) {
  const rates = new Map(euro.map((e) => [e.time, e]))
  let rate = euro[0]
  return candles.map((c) => {
    rate = rates.get(c.time) ?? rate
    const [open, close, middle] = [c.open / rate.open, c.close / rate.close, (rate.open + rate.close) / 2]
    return {
      ...c, open, close, high: Math.max(c.high / middle, open, close), low: Math.min(c.low / middle, open, close),
      quoteVolume: c.quoteVolume / middle,
    }
  })
}

export async function fetchCandles(symbol, range, warmup = 0) {
  if (getCurrency() === 'USD') return getCandles(symbol, range, warmup)
  return toEuro(...await Promise.all([getCandles(symbol, range, warmup), euroCandles(range, warmup)]))
}

// Οι προβλέψεις έρχονται σε δολάρια και αφορούν ώρες, οπότε αρκεί η τωρινή ισοτιμία
async function withRate(request, convert) {
  if (getCurrency() === 'USD') return request
  const [result, euro] = await Promise.all([request, euroCandles('DAY', 0)])
  return convert(result, euro.at(-1).close)
}

const limitsToEuro = (f, rate) => ({ ...f, price: f.price / rate, low: f.low / rate, high: f.high / rate })

export const fetchForecast = (symbol, algo) => withRate(getJson(`/api/v1/predict/${symbol}?algo=${algo}`), (f, rate) => ({
  ...f, predictedPrice: f.predictedPrice / rate, metrics: { ...f.metrics, rmse: f.metrics.rmse / rate, baseline_rmse: f.metrics.baseline_rmse / rate },
}))
export const fetchAllVolatility = () => withRate(getJson('/api/v1/predict/volatility'), (list, rate) => list.map((f) => limitsToEuro(f, rate)))
export const fetchVolatility = (symbol) => withRate(getJson(`/api/v1/predict/${symbol}/volatility`), limitsToEuro)

// Παλιές προβλέψεις: όλα τα ποσά μιας ημέρας με την ισοτιμία της αρχής της, ώστε να μην αλλάζει το αν βγήκε από τα όρια
export async function fetchPastVolatility(symbol) {
  const request = getJson(`/api/v1/predict/${symbol}/volatility/history`)
  if (getCurrency() === 'USD') return request
  const [days, euro] = await Promise.all([request, euroCandles('YEAR', 0)])
  const rates = new Map(euro.map((e) => [e.time, e.open]))
  return days.map((d) => {
    const rate = rates.get(d.time) ?? euro.at(-1).close
    return { ...limitsToEuro(d, rate), reachedLow: d.reachedLow / rate, reachedHigh: d.reachedHigh / rate }
  })
}
