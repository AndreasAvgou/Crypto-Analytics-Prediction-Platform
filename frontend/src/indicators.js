export const WARMUP = 150 // Κεριά πριν από το διάστημα. Φτάνουν για τον MA 50 και για να σταθεροποιηθεί το RSI.

// Κινητός μέσος των τελευταίων size τιμών. null όσο δεν υπάρχουν αρκετές.
export function movingAverage(values, size) {
  let sum = 0
  return values.map((v, i) => {
    sum += v - (i >= size ? values[i - size] : 0)
    return i >= size - 1 ? sum / size : null
  })
}

// RSI με την εξομάλυνση του Wilder, όπως στα περισσότερα γραφήματα
export function rsi(values, size) {
  let gain = 0
  let loss = 0
  return values.map((v, i) => {
    if (i === 0) return null
    const change = v - values[i - 1]
    const [up, down] = [Math.max(change, 0), Math.max(-change, 0)]
    if (i <= size) {
      gain += up / size
      loss += down / size
      if (i < size) return null
    } else {
      gain = (gain * (size - 1) + up) / size
      loss = (loss * (size - 1) + down) / size
    }
    if (gain + loss === 0) return 50 // Η τιμή δεν κινήθηκε καθόλου
    return (100 * gain) / (gain + loss)
  })
}

const closes = (candles) => candles.map((c) => c.close)

// Η τιμή έχει το χρώμα του νομίσματος, οπότε οι μέσοι όροι είναι ουδέτεροι, για να μη μοιάζουν ποτέ μαζί της
export const INDICATORS = [
  { id: 'volume', label: 'Όγκος', title: 'Αξία συναλλαγών σε κάθε κερί', color: '--muted', values: (candles) => candles.map((c) => c.quoteVolume) },
  { id: 'ma20', label: 'MA 20', title: 'Κινητός μέσος: μέση τιμή των τελευταίων 20 κεριών', color: '--ink', values: (candles) => movingAverage(closes(candles), 20) },
  { id: 'ma50', label: 'MA 50', title: 'Κινητός μέσος: μέση τιμή των τελευταίων 50 κεριών', color: '--muted', dashed: true, values: (candles) => movingAverage(closes(candles), 50) },
  { id: 'rsi', label: 'RSI 14', title: 'Ένταση ανόδου ή πτώσης, από 0 έως 100. Πάνω από 70 θεωρείται υπεραγορασμένο, κάτω από 30 υπερπουλημένο.', color: '--rsi', values: (candles) => rsi(closes(candles), 14) },
]
