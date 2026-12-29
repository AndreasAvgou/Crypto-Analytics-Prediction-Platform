import { coinName, ticker } from './coins.js'
import { useFavorites } from './favorites.js'

export default function CoinOptions({ symbols }) {
  const favorites = useFavorites()
  return symbols.map((s) => <option key={s} value={s}>{favorites.includes(s) && '★ '}{coinName(s)} ({ticker(s)})</option>)
}
