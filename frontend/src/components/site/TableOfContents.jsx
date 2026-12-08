import { useActiveHeading } from './useActiveHeading'

/** Sticky "On this page" list. headings: [{ id, text }] */
export default function TableOfContents({ headings, className = '' }) {
  const activeId = useActiveHeading(headings.map(h => h.id))

  return (
    <nav aria-label="On this page" className={className}>
      <div className="sticky top-[calc(var(--nav-h)+32px)]">
        <p className="t-label mb-3">On this page</p>
        <ul className="space-y-1 border-l border-hairline">
          {headings.map(h => (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                aria-current={activeId === h.id ? 'location' : undefined}
                className={`-ml-px block border-l py-1.5 pl-4 text-[13.5px] leading-snug no-underline transition-colors ${
                  activeId === h.id ? 'border-fg font-medium text-fg' : 'border-transparent text-fg-3 hover:text-fg'
                }`}
              >
                {h.text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
