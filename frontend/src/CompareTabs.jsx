const TABS = [['compare', 'Στο ίδιο γράφημα'], ['together', 'Ποια κινούνται μαζί']]

export default function CompareTabs({ active }) {
  return (
    <nav aria-label="Είδος σύγκρισης" className="flex w-fit gap-1 rounded-2xl bg-fill p-1 text-sm">
      {TABS.map(([page, label]) => (
        <a key={page} href={`#/${page}`} aria-current={page === active ? 'page' : undefined}
          className={`rounded-xl px-4 py-2 font-medium transition-colors ${page === active ? 'bg-ink text-page' : 'text-muted hover:text-ink'}`}>{label}</a>
      ))}
    </nav>
  )
}
