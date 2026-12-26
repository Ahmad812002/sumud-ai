import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Plus, Search } from 'lucide-react'
import AppPage from '../components/app/AppPage'
import ApplicationDetail from '../components/app/ApplicationDetail'
import ScorePill from '../components/app/ScorePill'
import Button from '../components/ui/Button'
import Dialog from '../components/ui/Dialog'
import Field from '../components/ui/Field'
import { useToast } from '../components/app/toast-context'
import { STATUSES, ago, dayAndTime, needsFollowUp, nextInterview, statusLabel, useApplications } from '../lib/applications'
import { saveFile, toCsv } from '../lib/files'

const SEARCH_FROM = 6 // fewer than this are easier to find by looking

const day = iso => iso?.slice(0, 10) ?? ''

function exportCsv(applications) {
  const rows = applications.map(app => [
    app.title, app.company, statusLabel(app.status), day(app.appliedAt), day(app.followedUpAt), app.interviewOn?.replace('T', ' '), app.score, app.url, app.notes,
  ])
  const head = ['Job title', 'Company', 'Status', 'Applied', 'Followed up', 'Interview', 'Score', 'Link', 'Notes']
  saveFile('applications.csv', toCsv([head, ...rows]), 'text/csv;charset=utf-8')
}

function JobCard({ app, onOpen, onDragStart, onDragEnd, dragging }) {
  const interview = nextInterview(app)
  const when = interview ? `Interview ${dayAndTime(interview)}` : app.status === 'saved' ? `Saved ${ago(app.createdAt)}` : app.status === 'applied' ? `Applied ${ago(app.appliedAt)}` : ago(app.movedAt)
  return (
    // Not a <button>: Firefox does not let you drag those.
    <div
      role="button"
      tabIndex={0}
      onKeyDown={e => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        onOpen()
      }}
      draggable
      data-dragging={dragging}
      onDragStart={e => {
        e.dataTransfer.setData('text/plain', app.id)
        e.dataTransfer.effectAllowed = 'move'
        onDragStart()
      }}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      className="job-card"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block break-words text-[15px] font-semibold leading-snug text-fg">{app.title || 'Untitled job'}</span>
          {app.company && <span className="mt-0.5 block truncate text-[14px] text-fg-2">{app.company}</span>}
        </span>
        <ScorePill score={app.score} />
      </span>
      <span className={`mt-3 block text-[13px] ${needsFollowUp(app) || interview ? 'font-semibold text-accent' : 'text-fg-3'}`}>
        {needsFollowUp(app) ? `${when}. Time to follow up` : when}
      </span>
    </div>
  )
}

function AddDialog({ onAdd, onClose }) {
  const [job, setJob] = useState({ title: '', company: '', url: '', status: 'saved' })
  const [error, setError] = useState('')
  const set = key => e => setJob(all => ({ ...all, [key]: e.target.value }))

  const submit = e => {
    e.preventDefault()
    if (!job.title.trim()) return setError('Give the job a title so you can find it again.')
    onAdd({ ...job, title: job.title.trim(), company: job.company.trim(), url: job.url.trim() })
  }

  return (
    <Dialog title="Add an application" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5 px-6 pb-6 pt-4">
        <Field label="Job title" error={error}>
          {field => <input {...field} autoFocus className="field h-12 px-4" value={job.title} onChange={e => { set('title')(e); setError('') }} />}
        </Field>
        <Field label="Company">
          {field => <input {...field} className="field h-12 px-4" value={job.company} onChange={set('company')} />}
        </Field>
        <Field label="Link to the post">
          {field => <input {...field} type="url" inputMode="url" className="field h-12 px-4" placeholder="https://" value={job.url} onChange={set('url')} />}
        </Field>
        <Field label="Where is it now?">
          {field => (
            <select {...field} className="field h-12 px-4" value={job.status} onChange={set('status')}>
              {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          )}
        </Field>
        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Add application</Button>
        </div>
      </form>
    </Dialog>
  )
}

export default function Applications() {
  const { toast } = useToast()
  const { applications, followUps, add, move, remove, restore, update } = useApplications()
  const [params, setParams] = useSearchParams()
  const [dragged, setDragged] = useState(null)
  const [over, setOver] = useState(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(null) // small screens show one status at a time

  const open = applications.find(app => app.id === params.get('open'))
  const adding = params.get('new') === '1'
  const close = () => setParams({})
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = applications.filter(app => {
    const text = `${app.title} ${app.company} ${app.notes}`.toLowerCase()
    return words.every(word => text.includes(word))
  })
  // While searching on a phone, jump to a status that has a match.
  const picked = words.length && !found.some(app => app.status === filter) ? null : filter
  const shown = picked ?? STATUSES.find(s => found.some(app => app.status === s.id))?.id ?? 'saved'

  const drop = status => {
    if (dragged) move(dragged, status)
    setDragged(null)
    setOver(null)
  }

  const addJob = job => {
    const { status, ...fields } = job
    const { app, saved } = add(fields)
    if (status !== 'saved') move(app.id, status)
    setFilter(status)
    close()
    toast(saved ? { tone: 'success', title: `${job.title} added` } : { tone: 'error', title: 'Your browser is out of space', description: 'This job is here until you close the tab. Clear old data in Settings to keep it.' })
  }

  const removeJob = app => {
    remove(app.id)
    close()
    toast({ tone: 'info', title: `${app.title || 'Job'} removed`, action: { label: 'Undo', onClick: () => restore(app) } })
  }

  const description = !applications.length
    ? 'Every job you’re thinking about, waiting on or done with, in one place.'
    : followUps.length
      ? `${followUps.length === 1 ? 'One application has' : `${followUps.length} applications have`} been quiet for a while. A short follow-up can help.`
      : 'Nothing needs your attention today.'

  return (
    <AppPage
      title="Applications"
      description={description}
      width="max-w-[1360px]"
      actions={
        <>
          {applications.length > 0 && <Button variant="secondary" onClick={() => exportCsv(applications)}><Download aria-hidden="true" /> Export</Button>}
          <Button onClick={() => setParams({ new: '1' })}><Plus aria-hidden="true" /> Add application</Button>
        </>
      }
    >
      {!applications.length ? (
        <div className="rounded-[var(--r-lg)] border-[1.5px] border-dashed border-[var(--hairline-strong)] px-6 py-16 text-center">
          <p className="t-display text-[22px]">Start with one job</p>
          <p className="mx-auto mt-3 max-w-[44ch] text-[15.5px] leading-relaxed text-fg-2">
            Score a post and save it from the result, or add one you’ve already applied to.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button to="/app/scorer">Score a job</Button>
            <Button variant="secondary" onClick={() => setParams({ new: '1' })}>Add one yourself</Button>
          </div>
        </div>
      ) : (
        <>
          {applications.length >= SEARCH_FROM && (
            <div className="relative mb-4 max-w-[360px]">
              <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
              <input type="search" aria-label="Search applications" placeholder="Search title, company or notes" className="field h-11 pl-11 pr-4" value={query} onChange={e => setQuery(e.target.value)} />
              <p role="status" className="sr-only">{words.length ? `${found.length} found` : ''}</p>
            </div>
          )}
          <div role="group" aria-label="Show status" className="-mx-[var(--gutter)] mb-4 flex gap-2 overflow-x-auto [scrollbar-width:none] px-[var(--gutter)] pb-1 lg:hidden">
            {STATUSES.map(s => {
              const count = found.filter(app => app.status === s.id).length
              return (
                <button key={s.id} type="button" aria-pressed={shown === s.id} onClick={() => setFilter(s.id)} className="pill">
                  {s.label} <span className="tnum opacity-70">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
            {STATUSES.map(status => {
              const jobs = found.filter(app => app.status === status.id)
              return (
                <section
                  key={status.id}
                  aria-labelledby={`col-${status.id}`}
                  data-over={over === status.id}
                  onDragOver={e => { if (dragged) { e.preventDefault(); setOver(status.id) } }}
                  onDragLeave={e => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
                  onDrop={e => { e.preventDefault(); drop(status.id) }}
                  className={`board-column min-w-0 bg-sunken p-2.5 lg:min-h-[420px] ${shown === status.id ? '' : 'max-lg:hidden'}`}
                >
                  <h2 id={`col-${status.id}`} className="flex items-center justify-between px-1.5 pb-2.5 pt-1 text-[14px] font-semibold text-fg max-lg:sr-only">
                    {status.label} <span className="tnum font-normal text-fg-3">{jobs.length}</span>
                  </h2>
                  <ul className="space-y-2">
                    {jobs.map(app => (
                      <li key={app.id}>
                        <JobCard
                          app={app}
                          dragging={dragged === app.id}
                          onOpen={() => setParams({ open: app.id })}
                          onDragStart={() => setDragged(app.id)}
                          onDragEnd={() => { setDragged(null); setOver(null) }}
                        />
                      </li>
                    ))}
                  </ul>
                  {!jobs.length && <p className="px-1.5 py-3 text-[13.5px] leading-snug text-fg-3">{words.length ? 'No match here' : status.empty}</p>}
                </section>
              )
            })}
          </div>
          <p className="mt-4 text-[13.5px] text-fg-3">
            <span className="max-lg:hidden">Drag a card to move it, or open it to change its status. </span>
            Applications are saved in this browser only.
          </p>
        </>
      )}

      {adding && <AddDialog onAdd={addJob} onClose={close} />}
      {open && (
        <ApplicationDetail
          key={open.id}
          app={open}
          onClose={close}
          onChange={changes => update(open.id, changes)}
          onMove={status => {
            move(open.id, status)
            toast({ tone: 'success', title: `Moved to ${statusLabel(status)}` })
          }}
          onRemove={() => removeJob(open)}
        />
      )}
    </AppPage>
  )
}
