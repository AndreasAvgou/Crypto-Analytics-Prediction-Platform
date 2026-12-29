import { ticker } from './coins.js'

// Τα λογότυπα είναι μέσα στην εφαρμογή. Για νέο νόμισμα αρκεί ένα αρχείο logos/ΣΥΜΒΟΛΟ.svg.
const files = import.meta.glob('./logos/*.svg', { eager: true, query: '?url', import: 'default' })

export default function CoinLogo({ symbol, size = 28, className = '' }) {
  const name = ticker(symbol)
  const src = files[`./logos/${name}.svg`]
  const style = { width: size, height: size }
  if (src) return <img data-logo src={src} alt="" draggable="false" style={style} className={`shrink-0 rounded-full ${className || 'shadow-[0_0_0_1px_rgb(128_128_128/0.35)]'}`} />
  return (
    <span data-logo aria-hidden="true" style={{ ...style, fontSize: size * 0.5 }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#2b2e34] leading-none font-bold text-white ${className}`}>
      {name[0]}
    </span>
  )
}
