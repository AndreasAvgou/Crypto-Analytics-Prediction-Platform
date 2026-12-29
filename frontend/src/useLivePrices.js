import { useEffect, useState } from 'react'

const RECONNECT_MS = 3000
const FLUSH_MS = 500 // Μαζεύουμε τα μηνύματα, για να μη ξαναζωγραφίζεται η οθόνη δεκάδες φορές το δευτερόλεπτο

// Η ζωντανή ροή στέλνει ένα νόμισμα μόνο όταν γίνει συναλλαγή, οπότε οι πρώτες τιμές όλων έρχονται από εδώ
async function fetchTickers(symbols) {
  const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(symbols))}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const rows = await res.json()
  return Object.fromEntries(rows.map((r) => [r.symbol, {
    price: +r.lastPrice, change: +r.priceChangePercent / 100, high: +r.highPrice, low: +r.lowPrice, volume: +r.quoteVolume,
  }]))
}

// Ζωντανές τιμές απευθείας από τη Binance, περίπου μία φορά το δευτερόλεπτο
export function useLivePrices(symbols) {
  const [tickers, setTickers] = useState({})
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!symbols.length) return undefined
    const streams = symbols.map((s) => `${s.toLowerCase()}@ticker`).join('/')
    let socket
    let timer
    let stopped = false
    let pending = {}

    const flush = setInterval(() => {
      if (!Object.keys(pending).length) return
      const batch = pending
      pending = {}
      setTickers((current) => {
        const next = { ...current }
        for (const [symbol, ticker] of Object.entries(batch)) next[symbol] = { ...ticker, previous: current[symbol]?.price }
        return next
      })
    }, FLUSH_MS)

    function connect() {
      const live = new Set() // Όσα έστειλε ήδη η ροή είναι νεότερα και δεν τα αντικαθιστούμε
      fetchTickers(symbols).then((all) => {
        for (const [symbol, ticker] of Object.entries(all)) if (!live.has(symbol)) pending[symbol] = ticker
      }).catch(() => {}) // Αν αποτύχει, οι τιμές έρχονται από τη ροή
      socket = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`)
      socket.onmessage = (event) => {
        const { data } = JSON.parse(event.data)
        setConnected(true)
        live.add(data.s)
        pending[data.s] = { price: +data.c, change: +data.P / 100, high: +data.h, low: +data.l, volume: +data.q }
      }
      socket.onclose = () => {
        if (stopped) return
        setConnected(false)
        timer = setTimeout(connect, RECONNECT_MS)
      }
    }

    connect()
    return () => { stopped = true; clearTimeout(timer); clearInterval(flush); socket.close() }
  }, [symbols])

  return { tickers, connected }
}
