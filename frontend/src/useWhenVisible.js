import { useEffect, useState } from 'react'

// Γίνεται true μόλις πλησιάσει το στοιχείο στην οθόνη, ώστε να μη ζητάμε από ξένες πηγές όσα δεν θα δει κανείς
export function useWhenVisible(ref) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect() }
    }, { rootMargin: '300px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return visible
}
