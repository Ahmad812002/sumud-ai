import { startTransition, useId, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthPage from './AuthPage'
import CheckInbox from './CheckInbox'
import EmailField from './EmailField'
import PasswordRules from './PasswordRules'
import { EMAIL_PROBLEM, PASSWORD_RULES, isEmail, passwordProblem } from './authForm'
import { useInboxStep } from './useInboxStep'
import { startWait } from './useResend'
import Button from '../../components/ui/Button'
import Field from '../../components/ui/Field'
import PasswordInput from '../../components/ui/PasswordInput'
import ErrorNotice from '../../components/feedback/ErrorNotice'
import { Spinner } from '../../components/app/AppPage'
import { useSession } from '../../auth/useSession'
import { signUp } from '../../services/api'

const inlineLink = 'font-semibold underline underline-offset-4'

export default function SignUp() {
  const { state } = useLocation()
  const session = useSession()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const rulesId = useId()
  const { sentTo, sentAt, openInbox, changeEmail } = useInboxStep(emailRef)

  const [email, setEmail] = useState(state?.email ?? state?.sentTo ?? '')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(false)

  if (session && !session.demo) return <Navigate to="/app" replace />

  // The branch grows with the form: the email brings out a quarter, the password the rest, a bit per character.
  const strength = PASSWORD_RULES.filter(rule => rule.test(password)).length / PASSWORD_RULES.length
  const grown = 0.3 + (isEmail(email) ? 0.25 : 0) + Math.min(password.length / 15, 1) * 0.25 + strength * 0.2

  const fail = fields => {
    setErrors(fields)
    ;(fields.email ? emailRef : passwordRef).current?.focus()
  }

  const submit = async e => {
    e?.preventDefault()
    if (busy) return
    setFailure(null)
    if (!isEmail(email)) return fail({ email: EMAIL_PROBLEM })
    const problem = passwordProblem(password)
    if (problem) return fail({ password: problem })

    setErrors({})
    setBusy(true)
    try {
      await signUp(email.trim(), password)
      startWait(email)
      // One update, so the form doesn't show up empty for a moment before the next step does.
      startTransition(() => {
        setPassword('')
        setBusy(false)
        openInbox(email)
      })
    } catch (err) {
      setBusy(false)
      if (err.code === 'USER_ALREADY_EXISTS') fail({ email: 'exists' })
      else if (err.fields?.email || err.fields?.password) fail(err.fields)
      else if (err.code === 'INVALID_INPUT') fail({ password: err.message })
      else setFailure(err)
    }
  }

  if (sentTo) {
    return (
      <>
        <title>Check your inbox · Sumud AI</title>
        <AuthPage
          grown={1}
          focusTitle
          title="Check your inbox"
          intro={<>We’ve emailed a link to <strong className="font-semibold text-fg">{sentTo}</strong>. Open it to confirm your address, then sign in.</>}
          demoPrompt="Want to see Sumud while you wait?"
          footer={<>Already confirmed? <Link to="/signin" state={{ email: sentTo }} className={`${inlineLink} text-fg`}>Sign in</Link></>}
        >
          <CheckInbox email={sentTo} sentAt={sentAt} onSent={() => openInbox(sentTo)} onChangeEmail={changeEmail} />
        </AuthPage>
      </>
    )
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
          <EmailField
            inputRef={emailRef}
            value={email}
            onChange={e => { setEmail(e.target.value); setErrors(all => ({ ...all, email: null })) }}
            error={errors.email === 'exists' ? (
              <>You already have an account with this email. <Link to="/signin" state={{ email }} className={inlineLink}>Sign in instead</Link></>
            ) : errors.email}
          />
          <div>
            <Field
              label="Password"
              error={errors.password}
              hint="A short sentence with a number and a full stop covers all of this."
            >
              {field => (
                <PasswordInput
                  {...field}
                  aria-describedby={`${field['aria-describedby']} ${rulesId}`}
                  inputRef={passwordRef}
                  name="new-password"
                  autoComplete="new-password"
                  // Safari makes up a password that already passes.
                  passwordrules="minlength: 15; required: upper; required: lower; required: digit; required: special;"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setErrors(all => ({ ...all, password: null })) }}
                />
              )}
            </Field>
            <PasswordRules id={rulesId} password={password} />
          </div>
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
