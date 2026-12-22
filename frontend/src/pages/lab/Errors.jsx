import { useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorNotice from '../../components/feedback/ErrorNotice'
import Field from '../../components/ui/Field'
import PasswordInput from '../../components/ui/PasswordInput'
import CheckInbox from '../auth/CheckInbox'
import EmailField from '../auth/EmailField'
import PasswordRules from '../auth/PasswordRules'
import UnconfirmedNotice from '../auth/UnconfirmedNotice'
import { passwordProblem } from '../auth/authForm'
import { ApiError } from '../../services/errors'

// Every code the backend or the browser can produce, with the message the server sends for it.
const GROUPS = [
  ['Connection', 'Couldn’t score this job', [
    { code: 'OFFLINE' }, { code: 'UNREACHABLE' }, { code: 'CLIENT_TIMEOUT' },
  ]],
  ['AI service', 'Couldn’t write the letter', [
    { code: 'AI_BUSY', ref: '7f3a91c2' }, { code: 'AI_TIMEOUT' }, { code: 'AI_UNAVAILABLE' }, { code: 'AI_BAD_RESPONSE' },
  ]],
  ['Sumud’s server', 'Couldn’t load your documents', [
    { code: 'INTERNAL_ERROR', ref: 'b20c4e11' }, { code: 'STORAGE_UNAVAILABLE', ref: '1d9e07aa' }, { code: 'SERVICE_UNAVAILABLE' }, { code: 'SERVER_MISCONFIGURED', ref: 'c4410fe8' },
  ]],
  ['Documents', 'Couldn’t add this file', [
    { code: 'UNSUPPORTED_FILE_TYPE', message: 'Sumud can’t read this kind of file. Use PDF, Word (.docx), text or Markdown.' },
    { code: 'FILE_TOO_LARGE', message: 'This file is 14 MB. The limit is 10 MB.' },
    { code: 'EMPTY_FILE', message: 'No text was found in this file. If it is a scan, add a version with text you can select.' },
    { code: 'DOCUMENT_UNREADABLE', message: 'The PDF is password-protected' },
    { code: 'DUPLICATE_DOCUMENT', message: 'cv.pdf is already in your documents' },
    { code: 'DOCUMENT_NOT_FOUND', message: 'This document was already removed' },
  ]],
  ['Needs a change first', 'Couldn’t score this job', [
    { code: 'NO_RELEVANT_DOCUMENTS', message: 'Nothing in your documents relates to this job yet. Add your CV or a project write-up first.' },
    { code: 'SESSION_EXPIRED' }, { code: 'TOO_MANY_REQUESTS' },
  ]],
]

const opened = Date.now()

/** Account errors sit in the form they belong to, so they are shown with the real pieces. */
function Accounts() {
  const [password, setPassword] = useState('sumud 2026')
  const field = 'max-w-[420px]'
  return (
    <section>
      <h2 className="t-display t-h3 mb-4">Accounts</h2>
      <ul className="space-y-8">
        <li className={field}>
          <p className="mb-1.5 font-mono text-[12.5px] text-fg-3">USER_ALREADY_EXISTS</p>
          <EmailField defaultValue="lina@example.com" error="You already have an account with this email. Sign in instead" />
        </li>
        <li className={field}>
          <p className="mb-1.5 font-mono text-[12.5px] text-fg-3">WRONG_CREDENTIALS</p>
          <Field label="Password" error="That email and password don’t match. Check both and try again.">
            {props => <PasswordInput {...props} autoComplete="off" defaultValue="wrong" />}
          </Field>
        </li>
        <li className={field}>
          <p className="mb-1.5 font-mono text-[12.5px] text-fg-3">Password rules</p>
          <Field label="Password" error={passwordProblem(password)}>
            {props => <PasswordInput {...props} autoComplete="off" value={password} onChange={e => setPassword(e.target.value)} />}
          </Field>
          <PasswordRules password={password} />
        </li>
        <li className={field}>
          <p className="mb-1.5 font-mono text-[12.5px] text-fg-3">EMAIL_NOT_CONFIRMED</p>
          <UnconfirmedNotice email="lina@example.com" />
        </li>
        <li className={field}>
          <p className="mb-1.5 font-mono text-[12.5px] text-fg-3">Waiting to send again</p>
          <CheckInbox email="sami@example.com" sentAt={opened} />
        </li>
        <li className="text-[15px] text-fg-2">
          Whole pages:{' '}
          {['confirmed', 'expired', 'failed'].map((link, i) => (
            <span key={link}>{i > 0 && ', '}<Link to={`/signin?link=${link}`} className="font-semibold text-fg underline underline-offset-4">link {link}</Link></span>
          ))}
        </li>
      </ul>
    </section>
  )
}

function Bomb() {
  throw new Error('Lab: a page crashed on purpose')
}

export default function Errors() {
  const [crash, setCrash] = useState(false)
  if (crash) return <Bomb />
  return (
    <div className="space-y-14">
      <Accounts />
      {GROUPS.map(([name, title, errors]) => (
        <section key={name}>
          <h2 className="t-display t-h3 mb-4">{name}</h2>
          <ul className="space-y-4">
            {errors.map(error => (
              <li key={error.code}>
                <p className="mb-1.5 font-mono text-[12.5px] text-fg-3">{error.code}</p>
                <ErrorNotice error={new ApiError(error)} title={title} onRetry={() => {}} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h2 className="t-display t-h3 mb-4">A page that crashes</h2>
        <button type="button" className="btn btn-secondary" onClick={() => setCrash(true)}><span>Crash this page</span></button>
      </section>
    </div>
  )
}
