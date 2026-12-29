export default function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md border border-line p-0.5">
      {options.map(([id, text, title]) => (
        <button key={id} type="button" title={title} aria-pressed={id === value} onClick={() => onChange(id)}
          className={`h-8 cursor-pointer rounded px-3 text-sm transition-colors ${id === value ? 'bg-ink text-surface' : 'text-muted hover:text-ink'}`}>
          {text}
        </button>
      ))}
    </div>
  )
}
