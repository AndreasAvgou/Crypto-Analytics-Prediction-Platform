const DAY = 86400

export const FREQUENCIES = [['week', 'Κάθε εβδομάδα', 'την εβδομάδα'], ['twoWeeks', 'Κάθε 2 εβδομάδες', 'κάθε 2 εβδομάδες'], ['month', 'Κάθε μήνα', 'τον μήνα']]

// Η n-οστή ημερομηνία αγοράς, σε δευτερόλεπτα UTC. Όταν ο μήνας δεν έχει τη μέρα (π.χ. 31), γίνεται την τελευταία του.
export function purchaseDate(start, frequency, n) {
  if (frequency !== 'month') return start + n * (frequency === 'week' ? 7 : 14) * DAY
  const first = new Date(start * 1000)
  const [year, month] = [first.getUTCFullYear(), first.getUTCMonth() + n]
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Date.UTC(year, month, Math.min(first.getUTCDate(), lastDay)) / 1000
}

// Σταθερό ποσό (amount) σε τακτά διαστήματα, στην τιμή κλεισίματος της ημέρας. fee: προμήθεια, π.χ. 0.001 για 0,1%.
export function simulateDca(candles, { amount, frequency, start, fee }) {
  const first = candles.findIndex((c) => c.time >= start)
  if (first < 0) return null
  const begin = candles[first].time
  const purchases = []
  const days = []
  let coins = 0
  let invested = 0
  for (const { time, close } of candles.slice(first)) {
    // while: αν λείπει κάποια μέρα από το ιστορικό, η αγορά γίνεται την επόμενη που υπάρχει
    while (purchaseDate(begin, frequency, purchases.length) <= time) {
      const bought = (amount * (1 - fee)) / close
      coins += bought
      invested += amount
      purchases.push({ time, price: close, bought, coins, invested })
    }
    days.push({ time, close, coins, invested, value: coins * close })
  }

  // Τα ίδια συνολικά χρήματα, όλα την πρώτη μέρα
  const lumpCoins = (invested * (1 - fee)) / candles[first].close
  const worst = days.reduce((low, d) => (d.value / d.invested < low.value / low.invested ? d : low))
  return {
    begin, purchases, days, coins, invested, lumpCoins,
    averagePrice: invested / coins,
    worst: { time: worst.time, change: worst.value / worst.invested - 1, loss: worst.value - worst.invested },
    // Η πρώτη μέρα είναι πάντα οριακά κάτω, λόγω προμήθειας, και δεν μετράει
    lossShare: days.length > 1 ? days.slice(1).filter((d) => d.value < d.invested).length / (days.length - 1) : 0,
  }
}
