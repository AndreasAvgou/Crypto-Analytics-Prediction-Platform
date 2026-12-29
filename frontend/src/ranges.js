export const RANGES = [['DAY', '1Η', '1 ημέρα'], ['WEEK', '7Η', '7 ημέρες'], ['MONTH', '30Η', '30 ημέρες'], ['YEAR', '1Ε', '1 έτος']]
const DAYS = { DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 }

// Κρατά μόνο τα κεριά του διαστήματος, χωρίς τα επιπλέον που ζητάμε για τους δείκτες
export function inRange(candles, range) {
  const start = candles.at(-1).time - DAYS[range] * 86400
  return candles.filter((c) => c.time > start)
}

// Τα κεριά με την τελευταία τιμή επάνω τους. Αν άρχισε νέα περίοδος, προστίθεται κερί.
export function withPrice(candles, price, step) {
  if (!price) return candles
  const last = candles.at(-1)
  const start = Math.floor(Date.now() / 1000 / step) * step
  if (start > last.time) {
    return [...candles, { time: start, open: last.close, high: Math.max(last.close, price), low: Math.min(last.close, price), close: price, volume: 0, quoteVolume: 0 }]
  }
  return [...candles.slice(0, -1), { ...last, high: Math.max(last.high, price), low: Math.min(last.low, price), close: price }]
}
