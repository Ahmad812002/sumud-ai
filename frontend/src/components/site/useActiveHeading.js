import { useEffect, useState } from 'react'

/** Returns the id of the heading currently being read, for "On this page" navigation. */
export function useActiveHeading(ids) {
  const [active, setActive] = useState(ids[0] ?? null)

  useEffect(() => {
    const nodes = ids.map(id => document.getElementById(id)).filter(Boolean)
    if (!nodes.length) return
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-80px 0px -65% 0px' },
    )
    nodes.forEach(node => observer.observe(node))
    return () => observer.disconnect()
  }, [ids])

  return active
}
