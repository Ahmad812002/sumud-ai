import { CircleAlert, RotateCcw } from 'lucide-react'
import Button from '../ui/Button'
import { describeError } from '../../services/errors'

/**
 * An error shown where the failed thing would have been, with the way forward
 * next to it. Use a toast instead only when the failure has no place on the page.
 */
export default function ErrorNotice({ error, title, onRetry, busy = false, className = '' }) {
  const { description, retryable, link, ref } = describeError(error, title)
  return (
    <div role="alert" className={`flex flex-wrap items-start gap-x-3 gap-y-4 rounded-[var(--r-lg)] bg-brand-red-soft p-5 ${className}`}>
      <CircleAlert size={20} className="mt-0.5 shrink-0 text-brand-red" aria-hidden="true" />
      <div className="min-w-[min(100%,250px)] flex-1">
        <p className="text-[15px] font-semibold text-fg">{title}</p>
        <p className="mt-1 max-w-[60ch] text-[14.5px] leading-relaxed text-fg-2">{description}</p>
        {ref && (
          <p className="mt-2 text-[13px] text-fg-2">
            If you write to us, mention reference <code className="select-all font-semibold text-fg">{ref}</code>.
          </p>
        )}
      </div>
      {(link || (retryable && onRetry)) && (
        <div className="flex shrink-0 gap-2">
          {link && <Button to={link.to} size="sm" variant="secondary">{link.label}</Button>}
          {retryable && onRetry && (
            <Button size="sm" variant="secondary" onClick={onRetry} disabled={busy}>
              <RotateCcw aria-hidden="true" /> Try again
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
