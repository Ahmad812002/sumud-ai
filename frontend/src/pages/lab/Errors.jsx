import { useState } from 'react'
import ErrorNotice from '../../components/feedback/ErrorNotice'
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
    { code: 'EMPTY_FILE', message: 'This file is empty. Check that it saved properly and add it again.' },
  ]],
  ['Needs a change first', 'Couldn’t score this job', [
    { code: 'NO_RELEVANT_DOCUMENTS', message: 'Nothing in your documents relates to this job yet. Add your CV or a project write-up first.' },
    { code: 'SESSION_EXPIRED' }, { code: 'TOO_MANY_REQUESTS' },
  ]],
]

function Bomb() {
  throw new Error('Lab: a page crashed on purpose')
}

export default function Errors() {
  const [crash, setCrash] = useState(false)
  if (crash) return <Bomb />
  return (
    <div className="space-y-14">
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
