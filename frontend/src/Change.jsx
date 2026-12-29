import { formatChange } from './format.js'

// plain: πάνω σε χρωματιστό φόντο το βέλος παίρνει το χρώμα των γραμμάτων
export default function Change({ value, plain = false }) {
  if (!Number.isFinite(value)) return <span className={plain ? '' : 'text-muted'}>–</span>
  const up = value > 0
  const color = plain ? '' : up ? 'text-good' : 'text-critical'
  return (
    <span className="whitespace-nowrap tabular-nums">
      {value !== 0 && <span aria-hidden="true" className={`mr-1 text-[0.7em] ${color}`}>{up ? '▲' : '▼'}</span>}
      {formatChange(value)}
    </span>
  )
}
