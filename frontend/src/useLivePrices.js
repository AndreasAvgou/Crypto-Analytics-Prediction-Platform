import { useEffect, useState } from 'react'

const RECONNECT_MS = 3000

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

    function connect() {
      socket = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`)
      socket.onmessage = (event) => {
        const { data } = JSON.parse(event.data)
        setConnected(true)
        setTickers((current) => ({
          ...current,
          [data.s]: { price: +data.c, previous: current[data.s]?.price, change: +data.P / 100, high: +data.h, low: +data.l, volume: +data.q },
        }))
      }
      socket.onclose = () => {
        if (stopped) return
        setConnected(false)
        timer = setTimeout(connect, RECONNECT_MS)
      }
    }

    connect()
    return () => { stopped = true; clearTimeout(timer); socket.close() }
  }, [symbols])

  return { tickers, connected }
}
