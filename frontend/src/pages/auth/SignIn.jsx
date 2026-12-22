import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import AuthPage from './AuthPage'
import BrokenLink from './BrokenLink'
import EmailField from './EmailField'
import UnconfirmedNotice from './UnconfirmedNotice'
import { EMAIL_PROBLEM, isEmail, safeNext, toSession } from './authForm'
import Button from '../../components/ui/Button'
import Field from '../../components/ui/Field'
import PasswordInput from '../../components/ui/PasswordInput'
import ErrorNotice from '../../components/feedback/ErrorNotice'
import { Spinner } from '../../components/app/AppPage'
import { useSession } from '../../auth/useSession'
import { signIn } from '../../services/api'
import { clearEndReason, startSession } from '../../services/session'

export default function SignIn() {
  const [params] = useSearchParams()
  const session = useSession()

  useEffect(() => clearEndReason(), [])

  // Also what moves on after a successful sign-in, here or in another tab.
  if (session && !session.demo) return <Navigate to={safeNext(params)} replace />

  // ?link= is how a visit from the confirmation email ended: see auth/emailLink.js.
  const link = params.get('link')
  if (link === 'expired' || link === 'failed') return <BrokenLink expired={link === 'expired'} />
  return <SignInForm confirmed={link === 'confirmed'} timedOut={params.get('reason') === 'expired'} />
}

function SignInForm({ confirmed, timedOut }) {
  const { state } = useLocation()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const [email, setEmail] = useState(state?.email ?? '')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [unconfirmed, setUnconfirmed] = useState(null)
  const [busy, setBusy] = useState(false)

  const fail = fields => {
    setErrors(fields)
    ;(fields.email ? emailRef : passwordRef).current?.focus()
  }

  const submit = async e => {
    e?.preventDefault()
    if (busy) return
    setFailure(null)
    setUnconfirmed(null)
    if (!isEmail(email)) return fail({ email: EMAIL_PROBLEM })
    if (!password) return fail({ password: 'Enter your password.' })

    setErrors({})
    setBusy(true)
    try {
      startSession(toSession(await signIn(email.trim(), password), email), remember)
    } catch (err) {
      setBusy(false)
      // Never says which of the two is wrong: that would tell a stranger who has an account.
      if (err.code === 'WRONG_CREDENTIALS') fail({ password: 'That email and password don’t match. Check both and try again.' })
      else if (err.code === 'EMAIL_NOT_CONFIRMED') setUnconfirmed(email.trim())
      else if (err.fields?.email || err.fields?.password) fail(err.fields)
      else setFailure(err)
    }
  }

  const notice = confirmed
    ? 'Your email is confirmed. Sign in to start.'
    : timedOut && 'Your session ended, so we signed you out. Sign in to pick up where you left off.'

  return (
    <>
      <title>Sign in · Sumud AI</title>
      <AuthPage
        title={confirmed ? 'You’re all set' : 'Welcome back'}
        intro={confirmed ? 'Add your CV next. Every score and letter starts from it.' : 'Your documents and preferences are where you left them.'}
        footer={<>New to Sumud? <Link to="/signup" state={{ email }} className="font-semibold text-fg underline underline-offset-4">Create an account</Link></>}
      >
        {notice && !unconfirmed && <p role="status" className="mb-6 rounded-[var(--r-md)] bg-accent-soft px-4 py-3 text-[14.5px] leading-relaxed text-fg">{notice}</p>}
        {unconfirmed && <UnconfirmedNotice email={unconfirmed} className="mb-6" />}
        {failure && <ErrorNotice error={failure} title="Couldn’t sign you in" onRetry={submit} busy={busy} className="mb-6" />}

        <form onSubmit={submit} noValidate className="space-y-5">
          <EmailField
            inputRef={emailRef}
            error={errors.email}
            value={email}
            onChange={e => { setEmail(e.target.value); setErrors(all => ({ ...all, email: null })) }}
          />
          <Field label="Password" error={errors.password}>
            {field => (
              <PasswordInput
                {...field}
                inputRef={passwordRef}
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={e => { setPassword(e.target.value); setErrors(all => ({ ...all, password: null })) }}
              />
            )}
          </Field>
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[15px] text-fg-2">
            <input type="checkbox" className="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
            Keep me signed in on this device
          </label>
          <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
            {busy ? <><Spinner /> Signing in…</> : 'Sign in'}
          </Button>
        </form>
      </AuthPage>
    </>
  )
}
