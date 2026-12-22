import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import AuthPage from './AuthPage'
import { isEmail, safeNext, toSession } from './authForm'
import Button from '../../components/ui/Button'
import Field from '../../components/ui/Field'
import PasswordInput from '../../components/ui/PasswordInput'
import ErrorNotice from '../../components/feedback/ErrorNotice'
import { Spinner } from '../../components/app/AppPage'
import { useSession } from '../../auth/useSession'
import { signIn } from '../../services/api'
import { clearEndReason, startSession } from '../../services/session'

const inlineLink = 'font-semibold underline underline-offset-4'

export default function SignIn() {
  const [params] = useSearchParams()
  const { state } = useLocation()
  const session = useSession()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const [email, setEmail] = useState(state?.email ?? '')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => clearEndReason(), [])

  // Also what moves on after a successful sign-in, here or in another tab.
  if (session && !session.demo) return <Navigate to={safeNext(params)} replace />

  const fail = fields => {
    setErrors(fields)
    ;(fields.email ? emailRef : passwordRef).current?.focus()
  }

  const submit = async e => {
    e?.preventDefault()
    if (busy) return
    setFailure(null)
    if (!isEmail(email)) return fail({ email: 'Enter your email address, like name@example.com.' })
    if (!password) return fail({ password: 'Enter your password.' })

    setErrors({})
    setBusy(true)
    try {
      startSession(toSession(await signIn(email, password), email), remember)
    } catch (err) {
      setBusy(false)
      if (err.code === 'WRONG_PASSWORD') fail({ password: 'That password doesn’t match this email. Check it and try again.' })
      else if (err.code === 'USER_NOT_FOUND') fail({ email: 'notFound' })
      else if (err.code === 'VALIDATION_ERROR') fail(err.fields)
      else setFailure(err)
    }
  }

  const notice =
    params.get('reason') === 'expired'
      ? 'Your session ended, so we signed you out. Sign in to pick up where you left off.'
      : state?.created && 'Your account is ready. Sign in to start.'

  return (
    <>
      <title>Sign in · Sumud AI</title>
      <AuthPage
        title="Welcome back"
        intro="Your documents and preferences are where you left them."
        footer={<>New to Sumud? <Link to="/signup" state={{ email }} className={`${inlineLink} text-fg`}>Create an account</Link></>}
      >
        {notice && <p role="status" className="mb-6 rounded-[var(--r-md)] bg-accent-soft px-4 py-3 text-[14.5px] leading-relaxed text-fg">{notice}</p>}
        {failure && <ErrorNotice error={failure} title="Couldn’t sign you in" onRetry={submit} busy={busy} className="mb-6" />}

        <form onSubmit={submit} noValidate className="space-y-5">
          <Field
            label="Email"
            error={errors.email === 'notFound' ? (
              <>There’s no account with this email. Check the spelling, or <Link to="/signup" state={{ email }} className={inlineLink}>create one</Link>.</>
            ) : errors.email}
          >
            {field => (
              <input
                {...field}
                ref={emailRef}
                type="email"
                name="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                className="field h-12 px-4"
                value={email}
                onChange={e => { setEmail(e.target.value); setErrors(all => ({ ...all, email: null })) }}
              />
            )}
          </Field>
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
