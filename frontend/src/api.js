async function getJson(url) {
  const res = await fetch(url)
  const body = await res.json().catch(() => null)
  if (!res.ok || body === null) {
    throw Object.assign(new Error(`HTTP ${res.status}`), { details: body?.details ?? '' })
  }
  return body
}

export const fetchSymbols = () => getJson('/api/v1/analytics/symbols')
export const fetchCandles = (symbol, range) => getJson(`/api/v1/market/candles/${symbol}?range=${range}`)
export const fetchForecast = (symbol, algo) => getJson(`/api/v1/predict/${symbol}?algo=${algo}`)
export const csvUrl = (symbol) => `/api/v1/analytics/export/${symbol}`
