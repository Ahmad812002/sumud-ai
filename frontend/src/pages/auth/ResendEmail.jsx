import { useId } from 'react'
import Button from '../../components/ui/Button'
import ErrorNotice from '../../components/feedback/ErrorNotice'
import { Spinner } from '../../components/app/AppPage'
import { useResend } from './useResend'

/** The seconds change on screen only; a screen reader hears one steady sentence, through the button. */
export function Wait({ id, seconds }) {
  return (
    <p id={id} className="mt-3 text-[13.5px] leading-snug text-fg-2">
      <span className="tnum" aria-hidden="true">You can ask for another in {seconds} s.</span>
      <span className="sr-only">You can ask for another within a minute.</span>
    </p>
  )
}

/** Sends the confirmation email again: button, countdown, result and error. `children` go beside the button. */
export default function ResendEmail({ email, sentAt, onSent, label = 'Send it again', className = '', children }) {
  const { send, wait, busy, sent, failure } = useResend(email, sentAt)
  const waitId = useId()
  const blocked = busy || wait > 0

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        {/* aria-disabled, not disabled: the button keeps focus while it waits. */}
        <Button
          variant="secondary"
          onClick={async () => { if (await send()) onSent?.() }}
          aria-disabled={blocked}
          aria-busy={busy}
          aria-describedby={wait > 0 ? waitId : undefined}
          className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        >
          {busy ? <><Spinner /> Sending…</> : label}
        </Button>
        {children}
      </div>
      <div role="status">
        {sent && (
          <p className="mt-3 text-[13.5px] leading-snug text-fg">
            If this address still needs confirming, a new link is on its way. Use the newest one.
          </p>
        )}
      </div>
      {wait > 0 && <Wait id={waitId} seconds={wait} />}
      {failure && <ErrorNotice error={failure} title="Couldn’t send the email" className="mt-4" />}
    </div>
  )
}
