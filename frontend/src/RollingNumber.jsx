const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

// Τα κλειδιά μετράνε από δεξιά, ώστε κάθε θέση (μονάδες, δεκάδες…) να μένει η ίδια στήλη όταν αλλάζει το πλήθος ψηφίων
export default function RollingNumber({ text }) {
  const chars = [...text]
  return (
    <span className="relative inline-block align-bottom">
      <span className="sr-only">{text}</span>
      <span className="roll" aria-hidden="true">
        {chars.map((c, i) => {
          const key = chars.length - i
          if (c < '0' || c > '9') return <span key={`${key}${c}`} className="whitespace-pre">{c}</span>
          return (
            <span key={key} className="roll-digit" style={{ transform: `translateY(${-10 * Number(c)}%)`, height: '12em' }}>
              {DIGITS.map((d) => <span key={d}>{d}</span>)}
            </span>
          )
        })}
      </span>
    </span>
  )
}
