import { Link } from 'react-router-dom'

/**
 * Mark + name. The mark is a square split on the diagonal, red over green,
 * a quiet nod to the flag that still reads as a product logo at 20px.
 * The Arabic name is decorative next to the Latin one, so it is hidden from screen readers.
 */
export default function Wordmark({ to = '/', className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 text-fg no-underline ${className}`} aria-label="Sumud AI home">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <rect width="22" height="22" rx="6" fill="var(--fg)" />
        <path d="M5 17V9.5L12.5 17Z" fill="var(--brand-red)" />
        <circle cx="15.5" cy="7" r="2" fill="#2fa36b" />
      </svg>
      <span className="font-display text-[19px] font-semibold leading-none tracking-[-0.03em]">Sumud</span>
      <span className="font-arabic text-[13px] font-semibold leading-none text-fg-3" aria-hidden="true" lang="ar">
        صمود
      </span>
    </Link>
  )
}
