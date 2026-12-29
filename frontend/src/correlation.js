const MIN_DAYS = 20 // Με λιγότερες κοινές μέρες το αποτέλεσμα είναι σχεδόν τυχαίο

// Ημερήσιες μεταβολές ανά ημερομηνία, χωρίς τη σημερινή μέρα που δεν έχει κλείσει
export function dailyMoves(candles) {
  const closed = candles.slice(0, -1)
  return new Map(closed.slice(1).map((c, i) => [c.time, Math.log(c.close / closed[i].close)]))
}

const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length

// Η θέση κάθε μέρας στη σειρά, από τη μεγαλύτερη πτώση ως τη μεγαλύτερη άνοδο
function ranks(values) {
  const result = []
  values.map((_, i) => i).sort((a, b) => values[a] - values[b]).forEach((i, place) => { result[i] = place })
  return result
}

// Το εύρος όπου βρίσκονται οι μισές, οι πιο συνηθισμένες, μέρες
function usualSpread(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length * 0.75)] - sorted[Math.floor(sorted.length * 0.25)]
}

function correlation(x, y) {
  const [meanX, meanY] = [mean(x), mean(y)]
  let [xx, yy, xy] = [0, 0, 0]
  for (let i = 0; i < x.length; i++) {
    xx += (x[i] - meanX) ** 2
    yy += (y[i] - meanY) ** 2
    xy += (x[i] - meanX) * (y[i] - meanY)
  }
  return xy / Math.sqrt(xx * yy)
}

// Πώς κινήθηκε το coin σε σχέση με το reference τις τελευταίες days μέρες
export function relation(reference, coin, days) {
  const times = [...reference.keys()].slice(-days).filter((t) => coin.has(t))
  if (times.length < MIN_DAYS) return null
  const x = times.map((t) => reference.get(t))
  const y = times.map((t) => coin.get(t))
  // Spearman: μετράει η σειρά των ημερών και όχι το μέγεθος, αλλιώς μία ακραία μέρα αλλάζει όλο το αποτέλεσμα
  const degree = correlation(ranks(x), ranks(y)) // 1 πάντα μαζί, 0 καμία σχέση, -1 πάντα αντίθετα
  return {
    days: times.length,
    degree,
    sameDirection: mean(x.map((v, i) => (v * y[i] > 0 ? 1 : 0))),
    response: degree * usualSpread(y) / usualSpread(x), // Πόσο κινείται συνήθως το coin για κάθε 1% του reference
  }
}

// Ποιο μέρος των νομισμάτων έπεσε, κατά μέσο όρο, τις συγκεκριμένες μέρες
export function fallingShare(coins, times) {
  return mean(times.map((time) => {
    const moves = coins.map((c) => c.get(time)).filter((m) => m !== undefined)
    return moves.filter((m) => m < 0).length / moves.length
  }).filter(Number.isFinite))
}

export const worstDays = (reference, count) => [...reference].sort((a, b) => a[1] - b[1]).slice(0, count).map(([time]) => time)
