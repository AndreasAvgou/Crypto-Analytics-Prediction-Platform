import { coinName } from './coins.js'
import { toggleFavorite, useFavorites } from './favorites.js'

const PATH = 'm12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z'

export function Star({ filled = true, className = 'size-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`inline-block shrink-0 ${filled ? 'text-star' : ''} ${className}`}
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d={PATH} /></svg>
  )
}

// Το relative z-10 το κρατά πάνω από τον σύνδεσμο που πιάνει όλη τη γραμμή των πινάκων
export default function FavoriteButton({ symbol, className = 'size-8 text-muted hover:bg-fill-strong' }) {
  const active = useFavorites().includes(symbol)
  return (
    <button type="button" aria-pressed={active} aria-label={`Αγαπημένο: ${coinName(symbol)}`} title={active ? 'Αφαίρεση από τα αγαπημένα' : 'Προσθήκη στα αγαπημένα'}
      onClick={() => toggleFavorite(symbol)}
      className={`relative z-10 grid shrink-0 cursor-pointer place-items-center rounded-xl transition-colors hover:text-ink ${className}`}>
      <Star filled={active} className="size-5" />
    </button>
  )
}
