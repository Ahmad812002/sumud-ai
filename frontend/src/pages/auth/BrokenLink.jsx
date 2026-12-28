import { useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AuthPage from './AuthPage'
import CheckInbox from './CheckInbox'
import EmailField from './EmailField'
import { Wait } from './ResendEmail'
import { EMAIL_PROBLEM, isEmail } from './authForm'
import { useInboxStep } from './useInboxStep'
import { useResend } from './useResend'
import Button from '../../components/ui/Button'
import ErrorNotice from '../../components/feedback/ErrorNotice'
import { Spinner } from '../../components/app/AppPage'

/**
 * Where a confirmation link that no longer works ends up. Some mail scanners open links
 * before the reader does, so "already confirmed, just sign in" has to be on offer too.
 */
export default function BrokenLink({ expired }) {
  const { state } = useLocation()
  const emailRef = useRef(null)
  const waitId = useId()
  const { sentTo, sentAt, openInbox, changeEmail } = useInboxStep(emailRef)
  const [email, setEmail] = useState(state?.email ?? state?.sentTo ?? '')
  const [error, setError] = useState(null)
  const { send, wait, busy, failure } = useResend(email)

  const fail = message => {
    setError(message)
    emailRef.current?.focus()
  }

  const submit = async e => {
    e.preventDefault()
    if (busy || wait > 0) return
    if (!isEmail(email)) return fail(EMAIL_PROBLEM)
    setError(null)
    if (await send()) openInbox(email)
  }

  const signInLink = (
    <>Already confirmed? <Link to="/signin" state={{ email: sentTo ?? email }} className="font-semibold text-fg underline underline-offset-4">Sign in</Link></>
  )

  if (sentTo) {
    return (
      <>
        <title>Check your inbox · Sumud AI</title>
        <AuthPage
          focusTitle
          title="Check your inbox"
          intro={<>If <strong className="font-semibold text-fg">{sentTo}</strong> still needs confirming, a new link is on its way there. Use the newest one.</>}
          demoPrompt="Want to see Sumud while you wait?"
          footer={signInLink}
        >
          <CheckInbox email={sentTo} sentAt={sentAt} onSent={() => openInbox(sentTo)} onChangeEmail={changeEmail} />
        </AuthPage>
      </>
    )
  }

  const title = expired ? 'This link has expired' : 'That link didn’t work'
  return (
    <>
      <title>{`${title} · Sumud AI`}</title>
      <AuthPage
        title={title}
        intro={`${expired ? 'It may be too old, or already used.' : 'We couldn’t confirm your email with it.'} Enter your email and we’ll send you a new one.`}
        footer={signInLink}
      >
        {failure && <ErrorNotice error={failure} title="Couldn’t send the email" className="mb-6" />}
        <form onSubmit={submit} noValidate className="space-y-5">
          <EmailField
            inputRef={emailRef}
            value={email}
            error={error}
            onChange={e => { setEmail(e.target.value); setError(null) }}
          />
          <div>
            <Button
              type="submit"
              size="lg"
              className="w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
              aria-disabled={busy || wait > 0}
              aria-busy={busy}
              aria-describedby={wait > 0 ? waitId : undefined}
            >
              {busy ? <><Spinner /> Sending…</> : 'Send a new link'}
            </Button>
            {wait > 0 && <Wait id={waitId} seconds={wait} />}
          </div>
        </form>
      </AuthPage>
    </>
  )
}
