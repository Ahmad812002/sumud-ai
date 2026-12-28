import ResendEmail from './ResendEmail'

/** The password was right, but the link in the confirmation email hasn't been opened yet. */
export default function UnconfirmedNotice({ email, className = '' }) {
  return (
    <div className={`rounded-[var(--r-lg)] bg-accent-soft p-5 ${className}`}>
      <div role="alert">
        <p className="text-[15px] font-semibold text-fg">Confirm your email first</p>
        <p className="mt-1 text-[14.5px] leading-relaxed text-fg-2 [overflow-wrap:anywhere]">
          Open the link we sent to <strong className="font-semibold text-fg">{email}</strong>, then sign in here. Can’t find
          it? Look in your spam folder, or get a new one.
        </p>
      </div>
      <ResendEmail email={email} label="Send a new link" className="mt-4" />
    </div>
  )
}
