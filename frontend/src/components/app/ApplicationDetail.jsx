import { useNavigate } from 'react-router-dom'
import { Copy, ExternalLink, MessageSquare, ScanSearch, Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import Dialog from '../ui/Dialog'
import Field from '../ui/Field'
import ScorePill from './ScorePill'
import { useToast } from './toast-context'
import { STATUSES, ago, needsFollowUp, useScores } from '../../lib/applications'

const isLink = url => /^https?:\/\/\S+\.\S+/i.test(url)

const followUpText = app => `Hello,

I applied for the ${app.title || 'open'} position${app.company ? ` at ${app.company}` : ''} on ${new Date(app.appliedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })} and wanted to ask whether there is any news. I’m still very interested, and happy to send anything else that would help.

Kind regards,`

function FollowUp({ app, onChange }) {
  const { toast } = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(followUpText(app))
      toast({ tone: 'success', title: 'Message copied', description: 'Add your name and send it from your own email.' })
    } catch {
      toast({ tone: 'error', title: 'Your browser blocked copying', description: 'Select the message and copy it yourself.' })
    }
  }
  return (
    <section aria-label="Follow up" className="rounded-[var(--r-md)] bg-accent-soft p-5">
      <p className="text-[15px] font-semibold text-fg">No answer since you applied {ago(app.appliedAt)}</p>
      <p className="mt-3 whitespace-pre-wrap text-[14.5px] leading-relaxed text-fg">{followUpText(app)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={copy}><Copy aria-hidden="true" /> Copy message</Button>
        <Button size="sm" variant="secondary" onClick={() => onChange({ followedUpAt: new Date().toISOString() })}>I’ve followed up</Button>
      </div>
    </section>
  )
}

/** Everything about one application. Every change saves as it is made. */
export default function ApplicationDetail({ app, onClose, onChange, onMove, onRemove }) {
  const navigate = useNavigate()
  const { scores } = useScores()
  const score = scores.find(s => s.id === app.scoreId)
  const text = key => ({ className: 'field h-12 px-4', value: app[key] ?? '', onChange: e => onChange({ [key]: e.target.value }) })

  const practise = () => {
    const job = [app.title, app.company && `at ${app.company}`].filter(Boolean).join(' ')
    const post = app.jobText ? ` The job post says:\n\n${app.jobText.slice(0, 2500)}` : ''
    navigate('/app/chat', { state: { ask: `Help me practise for an interview for ${job}. Ask me one question at a time and wait for my answer.${post}` } })
  }

  return (
    <Dialog title={app.title || 'Untitled job'} variant="side" onClose={onClose}>
      <div className="space-y-6 px-6 pb-8 pt-4">
        <div className="flex flex-wrap items-center gap-3 text-[14.5px] text-fg-2">
          <ScorePill score={app.score} />
          <span>{app.appliedAt ? `Applied ${ago(app.appliedAt)}` : `Saved ${ago(app.createdAt)}`}</span>
          {app.followedUpAt && <span>Followed up {ago(app.followedUpAt)}</span>}
        </div>

        {needsFollowUp(app) && <FollowUp app={app} onChange={onChange} />}

        <div className="flex flex-wrap gap-2">
          {score && (
            <Button variant="secondary" to={`/app/scorer?score=${score.id}`}>
              <ScanSearch aria-hidden="true" /> {score.letter ? 'Score and letter' : 'Score and reasons'}
            </Button>
          )}
          {app.status !== 'closed' && (
            <Button variant="secondary" onClick={practise}><MessageSquare aria-hidden="true" /> Practise the interview</Button>
          )}
          {isLink(app.url) && (
            <Button variant="secondary" href={app.url} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" /> Job post</Button>
          )}
        </div>

        <Field label="Status">
          {field => (
            <select {...field} className="field h-12 px-4" value={app.status} onChange={e => onMove(e.target.value)}>
              {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          )}
        </Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Job title">{field => <input {...field} {...text('title')} />}</Field>
          <Field label="Company">{field => <input {...field} {...text('company')} />}</Field>
        </div>
        <Field label="Link to the post" error={app.url && !isLink(app.url) ? 'Start the link with https:// to open it from here.' : undefined}>
          {field => <input {...field} type="url" inputMode="url" placeholder="https://" {...text('url')} />}
        </Field>
        <Field label="Notes" hint="Names, dates, what they asked. Saved as you type.">
          {field => (
            <textarea {...field} className="field min-h-[150px] resize-y p-4 leading-relaxed" value={app.notes} onChange={e => onChange({ notes: e.target.value })} />
          )}
        </Field>

        <div className="border-t border-hairline pt-5">
          <Button variant="ghost" className="-ml-3 text-brand-red" onClick={onRemove}><Trash2 aria-hidden="true" /> Remove this application</Button>
        </div>
      </div>
    </Dialog>
  )
}
