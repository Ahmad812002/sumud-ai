import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { getPreferences, listDocuments } from '../services/api'
import AppPage from '../components/app/AppPage'
import ScorePill from '../components/app/ScorePill'
import OliveTree from '../components/olive/OliveTree'
import Button from '../components/ui/Button'
import ErrorNotice from '../components/feedback/ErrorNotice'
import { ago, dayAndTime, nextInterview, useApplications, useScores } from '../lib/applications'
import { useLoad } from '../lib/useLoad'

const loadSetup = () => Promise.all([listDocuments(), getPreferences()]).then(([documents, preferences]) => ({ documents, preferences }))

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const jobName = ({ title, company }) => [title || 'Untitled job', company].filter(Boolean).join(', ')

function greeting() {
  const hour = new Date().getHours()
  return hour < 5 ? 'Still up?' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

function Setup({ hasDocuments, hasPreferences }) {
  const steps = [
    { done: hasDocuments, title: 'Add your first document', body: 'Your CV is the best place to start.', to: '/app/documents' },
    { done: hasPreferences, title: 'Say what you’re looking for', body: 'Place, hours, field. A sentence will do.', to: '/app/settings' },
    { done: false, title: 'Score your first job', body: 'Paste any post you’ve been looking at.', to: '/app/scorer' },
  ]
  const next = steps.findIndex(s => !s.done)
  return (
    <section aria-labelledby="setup">
      <h2 id="setup" className="t-display t-h3">Three things to get going</h2>
      <ol className="mt-4 divide-y divide-[var(--hairline)] border-y border-hairline">
        {steps.map((step, i) => (
          <li key={step.title} className="flex items-center gap-4 py-4">
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[14px] font-semibold ${step.done ? 'bg-brand-green text-bg' : 'bg-sunken text-fg-2'}`}>
              {step.done ? <Check size={15} strokeWidth={3} aria-label="Done" /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-[15.5px] font-semibold ${step.done ? 'text-fg-3' : 'text-fg'}`}>{step.title}</p>
              {!step.done && <p className="text-[14px] text-fg-2">{step.body}</p>}
            </div>
            {!step.done && <Button to={step.to} size="sm" variant={i === next ? 'primary' : 'secondary'}>Start</Button>}
          </li>
        ))}
      </ol>
    </section>
  )
}

function Row({ to, title, note, score, strong }) {
  return (
    <li>
      <Link to={to} className="group flex items-center gap-4 py-3.5 no-underline">
        <ScorePill score={score} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15.5px] font-medium text-fg underline-offset-4 group-hover:underline">{title}</span>
          <span className={`block truncate text-[13.5px] ${strong ? 'text-accent' : 'text-fg-3'}`}>{note}</span>
        </span>
        <ArrowRight size={16} className="shrink-0 text-fg-3" aria-hidden="true" />
      </Link>
    </li>
  )
}

function List({ title, children }) {
  return (
    <section>
      <h2 className="t-display t-h3">{title}</h2>
      <ul className="mt-2 divide-y divide-[var(--hairline)]">{children}</ul>
    </section>
  )
}

export default function Dashboard() {
  const setup = useLoad(loadSetup)
  const { applications, sent, interviews, followUps } = useApplications()
  const { scores } = useScores()

  const hasDocuments = setup.data?.documents.some(doc => doc.status === 'ready')
  const hasPreferences = Boolean(setup.data?.preferences)
  const needsSetup = setup.data && (!hasDocuments || !hasPreferences || (!scores.length && !applications.length))
  // The next one first; interviews without a date come after those that have one.
  const interviewing = applications
    .filter(app => app.status === 'interview')
    .map(app => ({ app, when: nextInterview(app) }))
    .sort((a, b) => (a.when?.getTime() ?? Infinity) - (b.when?.getTime() ?? Infinity) || 0)
  const unsent = applications.filter(app => app.status === 'saved').slice(0, 3)

  const status = interviewing[0]?.when
    ? `Your next interview is ${dayAndTime(interviewing[0].when)}.`
    : followUps.length
    ? `${plural(followUps.length, 'application')} could use a follow-up.`
    : interviewing.length
      ? `You have ${plural(interviewing.length, 'interview')} in progress.`
      : sent
        ? `${plural(sent, 'application')} sent so far. Every one counts.`
        : 'Your tree starts with the first application you send.'

  const counts = [
    { n: sent, label: sent === 1 ? 'application sent' : 'applications sent', note: 'a sprig each' },
    { n: interviews, label: interviews === 1 ? 'interview' : 'interviews', note: 'an olive each' },
  ]

  return (
    <AppPage title={greeting()} tabTitle="Home" description={status} actions={!needsSetup && <Button to="/app/scorer">Score a job</Button>}>
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-14">
        <section aria-label="Your progress" className="card overflow-hidden lg:sticky lg:top-8">
          <OliveTree
            sprigs={sent}
            olives={interviews}
            label={`Your tree: ${plural(sent, 'application')} sent, ${plural(interviews, 'interview')} reached`}
            className="block w-full px-4 pt-6"
          />
          <dl className="grid grid-cols-2 divide-x divide-[var(--hairline)] border-t border-hairline">
            {counts.map(({ n, label, note }) => (
              <div key={note} className="flex flex-col-reverse px-6 py-5">
                <dt className="text-[14.5px] text-fg-2">{label}<span className="block text-[13px] text-fg-3">{note}</span></dt>
                <dd className="tnum font-display text-[34px] font-semibold leading-tight text-fg">{n}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="space-y-10">
          {setup.error && <ErrorNotice error={setup.error} title="Couldn’t load your documents" onRetry={setup.reload} busy={setup.loading} />}
          {setup.loading && !setup.data && !setup.error && <div className="skeleton h-40 w-full" />}
          {needsSetup && <Setup hasDocuments={hasDocuments} hasPreferences={hasPreferences} />}

          {followUps.length > 0 && (
            <List title="Time to follow up">
              {followUps.map(app => <Row key={app.id} to={`/app/applications?open=${app.id}`} title={jobName(app)} note={`No answer since you applied ${ago(app.appliedAt)}`} score={app.score} strong />)}
            </List>
          )}
          {interviewing.length > 0 && (
            <List title="Interviews">
              {interviewing.map(({ app, when }) => <Row key={app.id} to={`/app/applications?open=${app.id}`} title={jobName(app)} note={when ? dayAndTime(when).replace(/^t/, 'T') : app.notes ? app.notes.split('\n')[0] : 'Open it to add a date or practise'} score={app.score} strong={Boolean(when)} />)}
            </List>
          )}
          {unsent.length > 0 && (
            <List title="Saved, not sent yet">
              {unsent.map(app => <Row key={app.id} to={`/app/applications?open=${app.id}`} title={jobName(app)} note={`Saved ${ago(app.createdAt)}`} score={app.score} />)}
            </List>
          )}
          {scores.length > 0 && (
            <List title="Recent scores">
              {scores.slice(0, 3).map(s => <Row key={s.id} to={`/app/scorer?score=${s.id}`} title={jobName(s.job)} note={s.letter ? 'Letter written' : `Scored ${ago(s.createdAt)}`} score={s.result.fit_score} />)}
            </List>
          )}
        </div>
      </div>
    </AppPage>
  )
}
