import Button from '../../components/ui/Button'
import ResendEmail from './ResendEmail'

/** What to do when the email doesn't show up. The page heading above it says where it was sent. */
export default function CheckInbox({ email, sentAt, onSent, onChangeEmail }) {
  return (
    <section aria-labelledby="no-email" className="card p-5 sm:p-6">
      <h2 id="no-email" className="text-[15.5px] font-semibold text-fg">Nothing there yet?</h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-fg-2">
        It can take a few minutes. Look in your spam folder, and check the address above for typos.
      </p>
      <ResendEmail email={email} sentAt={sentAt} onSent={onSent} className="mt-5">
        <Button variant="ghost" onClick={onChangeEmail}>Use a different email</Button>
      </ResendEmail>
    </section>
  )
}
