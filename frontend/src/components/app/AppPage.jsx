/** Standard page frame inside /app: title, one-line description, optional actions on the right. */
export default function AppPage({ title, tabTitle = title, description, actions, width = 'max-w-[1120px]', className = '', children }) {
  return (
    <div className={`mx-auto w-full ${width} px-[var(--gutter)] py-8 lg:py-12 ${className}`}>
      <title>{`${tabTitle} · Sumud AI`}</title>
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-10">
        <div>
          <h1 className="t-display text-[clamp(1.875rem,1.5rem+1.2vw,2.5rem)]">{title}</h1>
          {description && <p className="mt-2 max-w-[56ch] text-[15.5px] leading-relaxed text-fg-2">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

/** Small inline spinner that follows the current text colour. */
export function Spinner({ size = 16, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`animate-spin motion-reduce:animate-[spin_1.6s_linear_infinite] ${className}`}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
