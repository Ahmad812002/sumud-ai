import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

/**
 * One button for the whole site. Renders a router <Link> when given `to`,
 * a plain <a> when given `href`, and a <button> otherwise, so links stay
 * links (middle-click, prefetch, screen readers) while looking like buttons.
 *
 * size: 'lg' for the single action a section asks for, 'md' (default) for
 * the rest, 'sm' for desktop chrome only (it grows to 44px on touch screens).
 * arrow: adds a trailing arrow that nudges on hover, for forward-moving actions.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  arrow = false,
  to,
  href,
  className = '',
  children,
  ...props
}) {
  const classes = ['btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, className]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      <span>{children}</span>
      {arrow && <ArrowRight className="btn-arrow" aria-hidden="true" />}
    </>
  )

  if (to) return <Link to={to} className={classes} {...props}>{content}</Link>
  if (href) return <a href={href} className={classes} {...props}>{content}</a>
  return <button type="button" className={classes} {...props}>{content}</button>
}
