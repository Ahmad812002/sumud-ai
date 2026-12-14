/** Page-width wrapper with the site gutter. 1200px keeps lines and grids comfortable on wide screens. */
export function Container({ as: Tag = 'div', className = '', children, ...props }) {
  return (
    <Tag className={`mx-auto w-full max-w-[1200px] px-[var(--gutter)] ${className}`} {...props}>
      {children}
    </Tag>
  )
}

/**
 * A page section with an optional label, heading and intro.
 * `titleAs` keeps the heading order correct (h1 once per page, h2 for sections).
 */
export function Section({
  id,
  label,
  title,
  intro,
  titleAs: Title = 'h2',
  align = 'left',
  className = '',
  children,
}) {
  const centered = align === 'center'
  const hasHeader = label || title || intro

  return (
    <section id={id} className={`py-24 md:py-32 ${className}`}>
      <Container>
        {hasHeader && (
          <header className={`mb-14 max-w-[640px] md:mb-16 ${centered ? 'mx-auto text-center' : ''}`}>
            {label && <p className="t-label mb-4">{label}</p>}
            {title && <Title className="t-display t-h2">{title}</Title>}
            {intro && <p className="t-lead mt-5">{intro}</p>}
          </header>
        )}
        {children}
      </Container>
    </section>
  )
}

export function Card({ as: Tag = 'div', sunken = false, className = '', children, ...props }) {
  return (
    <Tag className={`${sunken ? 'card-sunken' : 'card'} ${className}`} {...props}>
      {children}
    </Tag>
  )
}

/** tone: neutral | green | red */
export function Chip({ tone = 'neutral', className = '', children }) {
  const toneClass = tone === 'neutral' ? '' : `chip-${tone}`
  return <span className={`chip ${toneClass} ${className}`}>{children}</span>
}
