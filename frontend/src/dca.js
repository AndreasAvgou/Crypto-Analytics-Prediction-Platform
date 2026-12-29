const DAY = 86400
const PATHS = 4000

export const FREQUENCIES = [['week', 'Κάθε εβδομάδα'], ['twoWeeks', 'Κάθε 2 εβδομάδες'], ['month', 'Κάθε μήνα']]

// Δοκιμή σε 50 νομίσματα, με μηνιαίες αγορές που ξεκινούσαν από το 2018 και μετά και μόνο με όσα ήταν γνωστά τότε.
// coverage: πόσο συχνά η αξία έπεσε μέσα στα όρια. profit: πόσο συχνά βγήκε κέρδος.
export const HORIZONS = [
  { months: 6, short: '6Μ', label: '6 μήνες', coverage: 0.83, profit: 0.42 },
  { months: 12, short: '1Ε', label: '1 έτος', coverage: 0.82, profit: 0.43 },
  { months: 24, short: '2Ε', label: '2 έτη', coverage: 0.81, profit: 0.48 },
  { months: 36, short: '3Ε', label: '3 έτη', coverage: 0.89, profit: 0.54 },
]

// Η n-οστή ημερομηνία αγοράς, σε δευτερόλεπτα UTC. Όταν ο μήνας δεν έχει τη μέρα (π.χ. 31), γίνεται την τελευταία του.
export function purchaseDate(start, frequency, n) {
  if (frequency !== 'month') return start + n * (frequency === 'week' ? 7 : 14) * DAY
  const first = new Date(start * 1000)
  const [year, month] = [first.getUTCFullYear(), first.getUTCMonth() + n]
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Date.UTC(year, month, Math.min(first.getUTCDate(), lastDay)) / 1000
}

// Τυπική απόκλιση των ημερήσιων λογαριθμικών μεταβολών
export function dailyVolatility(closes) {
  const moves = closes.slice(1).map((close, i) => Math.log(close / closes[i]))
  const mean = moves.reduce((sum, m) => sum + m, 0) / moves.length
  return Math.sqrt(moves.reduce((sum, m) => sum + (m - mean) ** 2, 0) / moves.length)
}

// Σταθερή ακολουθία τυχαίων αριθμών (mulberry32), για να μην αλλάζει το αποτέλεσμα σε κάθε άνοιγμα
function randomNormals(seed) {
  let state = seed
  const uniform = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform())
}

function limits(values) {
  const sorted = Float64Array.from(values).sort()
  const at = (q) => sorted[Math.round(q * (sorted.length - 1))]
  return { low: at(0.1), mid: at(0.5), high: at(0.9) }
}

// Πιθανές πορείες της τιμής με τη διακύμανση του νομίσματος, χωρίς υπόθεση για άνοδο ή πτώση.
// Όλα τα ποσά είναι για αγορές του 1 $ ή €, οπότε πολλαπλασιάζονται με το ποσό του χρήστη.
export function forecastDca({ volatility, frequency, months, start, fee }) {
  const end = purchaseDate(start, 'month', months)
  const total = (end - start) / DAY
  const buys = new Set()
  while (purchaseDate(start, frequency, buys.size) < end) buys.add((purchaseDate(start, frequency, buys.size) - start) / DAY)
  const step = Math.ceil(total / 90)
  const samples = new Set([total])
  for (let day = 0; day < total; day += step) samples.add(day)
  const events = [...new Set([...buys, ...samples])].sort((a, b) => a - b)

  const normal = randomNormals(1)
  const logPrice = new Float64Array(PATHS)
  const coins = new Float64Array(PATHS)
  const values = new Float64Array(PATHS)
  const points = []
  let invested = 0
  let previous = 0
  for (const day of events) {
    const spread = volatility * Math.sqrt(day - previous)
    // Οι πορείες πάνε ζευγάρια, η μία καθρέφτης της άλλης, για πιο σταθερό αποτέλεσμα
    for (let i = 0; i < PATHS; i += 2) {
      const move = spread * normal()
      logPrice[i] += move
      logPrice[i + 1] -= move
    }
    if (buys.has(day)) {
      invested += 1
      for (let i = 0; i < PATHS; i++) coins[i] += (1 - fee) * Math.exp(-logPrice[i])
    }
    if (samples.has(day)) {
      for (let i = 0; i < PATHS; i++) values[i] = coins[i] * Math.exp(logPrice[i])
      points.push({ time: start + day * DAY, invested, ...limits(values) })
    }
    previous = day
  }

  const lump = logPrice.map((p) => invested * (1 - fee) * Math.exp(p))
  const share = (test) => values.filter(test).length / PATHS
  return {
    end, invested, points,
    final: points.at(-1),
    lump: limits(lump),
    profit: share((v) => v > invested),
    beatsLump: share((v, i) => v > lump[i]),
    // Αξία αν η τιμή πάει σταδιακά, με σταθερό ρυθμό, στο ratio φορές τη σημερινή
    valueAt: (ratio) => [...buys].reduce((sum, day) => sum + (1 - fee) * ratio ** (1 - day / total), 0),
  }
}
