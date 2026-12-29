import { currencySymbol } from './currency.js'

const signedPercent = new Intl.NumberFormat('el-GR', {
  style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero',
})
const shortSignedPercent = new Intl.NumberFormat('el-GR', {
  style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero',
})
const percent = new Intl.NumberFormat('el-GR', { style: 'percent', maximumFractionDigits: 1 })
const compact = new Intl.NumberFormat('el-GR', { notation: 'compact', maximumFractionDigits: 1 })
const dateTime = new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
const date = new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short', year: 'numeric' })
const time = new Intl.DateTimeFormat('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
const day = new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short' })
const month = new Intl.DateTimeFormat('el-GR', { month: 'short', year: 'numeric' })

const valid = (v) => typeof v === 'number' && Number.isFinite(v)

// Τα φθηνά νομίσματα χρειάζονται περισσότερα δεκαδικά
export function digitsFor(price) {
  if (price >= 10) return 2
  if (price >= 1) return 4
  if (price >= 0.01) return 5
  return price > 0 ? Math.min(8, Math.ceil(-Math.log10(price)) + 3) : 5
}

export function formatPrice(v, digits) {
  if (!valid(v)) return '–'
  return v.toLocaleString('el-GR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export const formatCash = (v, digits = digitsFor(v)) => (valid(v) ? `${formatPrice(v, digits)} ${currencySymbol()}` : '–')
// Ποσά με λεπτά μόνο όπου έχουν σημασία: 1.850, αλλά 1.962,50
export const formatMoney = (v) => formatCash(v, Math.round(v * 100) % 100 === 0 ? 0 : 2)
// Για εκτιμήσεις, όπου τα λεπτά δεν λένε τίποτα
export const formatRounded = (v) => formatCash(v, Math.abs(v) < 100 && v !== 0 ? 2 : 0)
export const formatChange = (v) => (valid(v) ? signedPercent.format(v) : '–')
export const formatChangeShort = (v) => (valid(v) ? shortSignedPercent.format(v) : '–')
export const formatPercent = (v) => (valid(v) ? percent.format(v) : '–')
export const formatVolume = (v) => (valid(v) ? `${compact.format(v)} ${currencySymbol()}` : '–')

// Οι ώρες του γραφήματος έρχονται σε δευτερόλεπτα UTC και εμφανίζονται σε τοπική ώρα
export const formatDateTime = (s) => dateTime.format(s * 1000)
export const formatDate = (s) => date.format(s * 1000)
export const formatTime = (s) => time.format(s * 1000)
export const formatDay = (s) => day.format(s * 1000)
export const formatMonth = (s) => month.format(s * 1000)

const ago = new Intl.RelativeTimeFormat('el-GR', { numeric: 'auto' })
export function formatAgo(s) {
  const minutes = Math.max(0, Math.round(Date.now() / 60000 - s / 60))
  if (minutes < 60) return ago.format(-minutes, 'minute')
  return minutes < 24 * 60 ? ago.format(-Math.round(minutes / 60), 'hour') : ago.format(-Math.round(minutes / 1440), 'day')
}

// Ποσό όπως γράφεται στα ελληνικά (1.500,25), αλλά δεκτό και το 0.5. Επιστρέφει NaN αν δεν είναι αριθμός.
export function parseAmount(text) {
  let clean = String(text).replace(/\s/g, '')
  const thousands = /^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(clean)
  if (thousands) clean = clean.replaceAll('.', '')
  clean = clean.replace(',', '.')
  return /^(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : NaN
}
