import { useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import AuthPage from './AuthPage'
import { MIN_PASSWORD, isEmail, toSession } from './authForm'
import Button from '../../components/ui/Button'
import Field from '../../components/ui/Field'
import PasswordInput from '../../components/ui/PasswordInput'
import ErrorNotice from '../../components/feedback/ErrorNotice'
import { Spinner } from '../../components/app/AppPage'
import { useSession } from '../../auth/useSession'
import { signIn, signUp } from '../../services/api'
import { startSession } from '../../services/session'

const inlineLink = 'font-semibold underline underline-offset-4'

export default function SignUp() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const session = useSession()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const [email, setEmail] = useState(state?.email ?? '')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(false)

  if (session && !session.demo) return <Navigate to="/app" replace />

  const longEnough = password.length >= MIN_PASSWORD
  // The branch grows with the form: the email brings out a quarter, every password character a bit more.
  const grown = 0.3 + (isEmail(email) ? 0.25 : 0) + Math.min(password.length / MIN_PASSWORD, 1) * 0.45

  const fail = fields => {
    setErrors(fields)
    ;(fields.email ? emailRef : passwordRef).current?.focus()
  }

  const submit = async e => {
    e?.preventDefault()
    if (busy) return
    setFailure(null)
    if (!isEmail(email)) return fail({ email: 'Enter your email address, like name@example.com.' })
    if (!longEnough) return fail({ password: `Use at least ${MIN_PASSWORD} characters. A short sentence works well.` })

    setErrors({})
    setBusy(true)
    try {
      await signUp(email, password)
    } catch (err) {
      setBusy(false)
      if (err.code === 'USER_ALREADY_EXISTS') return fail({ email: 'exists' })
      if (err.code === 'VALIDATION_ERROR') return fail(err.fields)
      if (err.code === 'INVALID_INPUT') return fail({ password: err.message })
      return setFailure(err)
    }
    try {
      startSession(toSession(await signIn(email, password), email))
    } catch {
      // The account exists now, so sending the form again would only say "already exists".
      navigate('/signin', { replace: true, state: { email, created: true } })
    }
  }

  return (
    <>
      <title>Create your account · Sumud AI</title>
      <AuthPage
        grown={grown}
        title="Create your account"
        intro="Add your CV once. Every application after that starts from your real experience."
        footer={<>Already have an account? <Link to="/signin" state={{ email }} className={`${inlineLink} text-fg`}>Sign in</Link></>}
      >
        {failure && <ErrorNotice error={failure} title="Couldn’t create your account" onRetry={submit} busy={busy} className="mb-6" />}

        <form onSubmit={submit} noValidate className="space-y-5">
          <Field
            label="Email"
            error={errors.email === 'exists' ? (
              <>You already have an account with this email. <Link to="/signin" state={{ email }} className={inlineLink}>Sign in instead</Link></>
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
          <Field
            label="Password"
            error={errors.password}
            hint="A short sentence is easier to remember than a complicated word."
            aside={
              <span className={`tnum inline-flex items-center gap-1 text-[13px] ${longEnough ? 'font-semibold text-brand-green' : 'text-fg-3'}`}>
                {longEnough ? <><Check size={14} strokeWidth={3} aria-hidden="true" /> Long enough</> : `${password.length} of ${MIN_PASSWORD} characters`}
              </span>
            }
          >
            {field => (
              <PasswordInput
                {...field}
                inputRef={passwordRef}
                name="new-password"
                autoComplete="new-password"
                value={password}
                onChange={e => { setPassword(e.target.value); setErrors(all => ({ ...all, password: null })) }}
              />
            )}
          </Field>
          <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
            {busy ? <><Spinner /> Creating your account…</> : 'Create account'}
          </Button>
          <p className="text-[13.5px] leading-relaxed text-fg-3">
            By creating an account you agree to the <Link to="/terms" className="text-fg-2 underline underline-offset-4">terms</Link>.
            Read <Link to="/privacy" className="text-fg-2 underline underline-offset-4">how your data is handled</Link>.
          </p>
        </form>
      </AuthPage>
    </>
  )
}
