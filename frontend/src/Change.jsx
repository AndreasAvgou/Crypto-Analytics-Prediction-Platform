import { formatChange } from './format.js'

export default function Change({ value }) {
  if (!Number.isFinite(value)) return <span className="text-muted">–</span>
  const up = value > 0
  return (
    <span className="whitespace-nowrap tabular-nums">
      {value !== 0 && <span aria-hidden="true" className={`mr-1 text-[0.7em] ${up ? 'text-good' : 'text-critical'}`}>{up ? '▲' : '▼'}</span>}
      {formatChange(value)}
    </span>
  )
}
