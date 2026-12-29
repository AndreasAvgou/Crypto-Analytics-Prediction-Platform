import { useEffect, useMemo, useState } from 'react'
import { useCurrency } from './currency.js'

const EURO = 'EURUSDT' // Πόσα δολάρια κάνει 1 ευρώ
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

// Η μεταβολή σε ευρώ διαφέρει λίγο, γιατί μέσα στο 24ωρο κινήθηκε και η ισοτιμία
const toEuro = (t, euro) => ({
  price: t.price / euro.price, previous: t.previous / euro.price, high: t.high / euro.price, low: t.low / euro.price,
  volume: t.volume / euro.price, change: (1 + t.change) / (1 + euro.change) - 1,
})

// Ζωντανές τιμές απευθείας από τη Binance, περίπου μία φορά το δευτερόλεπτο
// tickers: στο νόμισμα που διάλεξες. euro: η ισοτιμία, πάντα σε δολάρια.
export function useLivePrices(symbols) {
  const [all, setTickers] = useState({})
  const currency = useCurrency()
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!symbols.length) return undefined
    const streams = [...symbols, EURO].map((s) => `${s.toLowerCase()}@ticker`).join('/')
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
      fetchTickers([...symbols, EURO]).then((all) => {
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

  const { [EURO]: euro } = all
  const tickers = useMemo(() => {
    const { [EURO]: rate, ...coins } = all
    if (currency === 'USD') return coins
    return rate ? Object.fromEntries(Object.entries(coins).map(([s, t]) => [s, toEuro(t, rate)])) : {}
  }, [all, currency])

  return { tickers, connected, euro }
}
