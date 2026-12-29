async function getJson(url) {
  const res = await fetch(url)
  const body = await res.json().catch(() => null)
  if (!res.ok || body === null) {
    throw Object.assign(new Error(`HTTP ${res.status}`), { details: body?.details ?? '' })
  }
  return body
}

export const fetchSymbols = () => getJson('/api/v1/market/symbols')
export const fetchCandles = (symbol, range, warmup = 0) => getJson(`/api/v1/market/candles/${symbol}?range=${range}&warmup=${warmup}`)
export const fetchForecast = (symbol, algo) => getJson(`/api/v1/predict/${symbol}?algo=${algo}`)
export const fetchVolatility = (symbol) => getJson(`/api/v1/predict/${symbol}/volatility`)
export const fetchHistory = (symbol) => getJson(`/api/v1/market/history/${symbol}`)
