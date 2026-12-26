import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BookmarkCheck, BookmarkPlus, PenLine, X } from 'lucide-react'
import { scoreJob, generateCoverLetter } from '../services/api'
import { ApiError } from '../services/errors'
import AppPage, { Spinner } from '../components/app/AppPage'
import Button from '../components/ui/Button'
import ErrorNotice from '../components/feedback/ErrorNotice'
import LetterEditor from '../components/app/LetterEditor'
import ScorePill from '../components/app/ScorePill'
import ScoreResult from '../components/app/ScoreResult'
import { useToast } from '../components/app/toast-context'
import { useSession } from '../auth/useSession'
import { JOB_POSTS, PERSON } from '../demo/sample'
import { useStored } from '../lib/store'
import { ago, guessJob, useApplications, useScores } from '../lib/applications'
import { NAME_LINE, buildLetter } from '../lib/letter'
import { NO_DETAILS } from '../lib/letterTemplates'
import { scrollBehavior } from '../lib/motion'

const MIN_LENGTH = 50
const SLOW_AFTER = 9000
const NOTHING_YET = {}

const jobName = ({ title, company }) => [title || 'Untitled job', company].filter(Boolean).join(', ')

function Scoring({ onCancel }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="card p-6 md:p-8">
      <div className="flex items-center justify-between gap-4">
        <p role="status" className="text-[15.5px] text-fg">
          {slow ? 'Still reading. Long posts can take up to a minute.' : 'Reading the post and looking through your documents…'}
        </p>
        <Button variant="ghost" size="sm" onClick={onCancel}><X aria-hidden="true" /> Cancel</Button>
      </div>
      <div className="mt-7 flex items-center gap-7" aria-hidden="true">
        <div className="skeleton h-28 w-28 shrink-0 !rounded-full" />
        <div className="flex-1 space-y-3">
          <div className="skeleton h-4 w-2/5" />
          <div className="skeleton h-7 w-3/5" />
        </div>
      </div>
      <div className="mt-8 space-y-3" aria-hidden="true">
        {['w-full', 'w-11/12', 'w-2/3'].map(w => <div key={w} className={`skeleton h-4 ${w}`} />)}
      </div>
    </div>
  )
}

function EarlierScores({ scores }) {
  if (!scores.length) {
    return (
      <div className="rounded-[var(--r-lg)] border-[1.5px] border-dashed border-[var(--hairline-strong)] px-7 py-12 text-center">
        <p className="text-[16px] font-semibold text-fg">Your result shows up here</p>
        <p className="mx-auto mt-2 max-w-[40ch] text-[15px] leading-relaxed text-fg-2">
          A score from 0 to 100, what you can already prove, and the gaps to think about before you apply.
        </p>
      </div>
    )
  }
  return (
    <section aria-labelledby="earlier">
      <h2 id="earlier" className="text-[16px] font-semibold text-fg">Earlier scores</h2>
      <ul className="mt-3 space-y-2">
        {scores.map(score => (
          <li key={score.id}>
            <Link to={`?score=${score.id}`} className="job-card flex items-center gap-4 no-underline">
              <ScorePill score={score.result.fit_score} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-fg">{jobName(score.job)}</span>
              <span className="shrink-0 text-[13.5px] text-fg-3">{ago(score.createdAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function JobScorer() {
  const id = useId()
  const { toast } = useToast()
  const session = useSession()
  const [params, setParams] = useSearchParams()
  const { scores, addScore, updateScore } = useScores()
  const { applications, add, update } = useApplications()
  const [savedDetails, setSavedDetails] = useStored('letter-details', NOTHING_YET)
  const details = useMemo(
    () => ({ ...NO_DETAILS, email: session?.demo ? 'lina@example.com' : session?.email ?? '', ...(session?.demo && { name: PERSON.name, address: PERSON.place }), ...savedDetails }),
    [savedDetails, session],
  )
  const [draft, setDraft] = useStored('job-draft', '') // survives a reload or a trip to another page
  const inputRef = useRef(null)
  const resultRef = useRef(null)
  const letterRef = useRef(null)
  const request = useRef(null)

  const [inputError, setInputError] = useState('')
  const [scoring, setScoring] = useState(false)
  const [scoreError, setScoreError] = useState(null)
  const [writing, setWriting] = useState(false)
  const [letterError, setLetterError] = useState(null)

  const current = scores.find(s => s.id === params.get('score'))
  const application = current && applications.find(app => app.scoreId === current.id)

  useEffect(() => () => request.current?.abort(), [])

  const score = async e => {
    e?.preventDefault()
    const jobText = draft.trim()
    if (jobText.length < MIN_LENGTH) {
      setInputError('That’s too short to score. Paste the whole post, including the requirements.')
      inputRef.current?.focus()
      return
    }
    request.current?.abort()
    const controller = (request.current = new AbortController())
    setScoring(true)
    setScoreError(null)
    setLetterError(null)
    setParams({})
    requestAnimationFrame(() => {
      if (window.innerWidth < 1024) resultRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    })
    try {
      const result = await scoreJob(jobText, controller.signal)
      const entry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), job: guessJob(jobText), jobText, result, letter: '' }
      addScore(entry, applications.map(app => app.scoreId))
      setParams({ score: entry.id })
    } catch (err) {
      if (!controller.signal.aborted) setScoreError(err)
    } finally {
      if (request.current === controller) setScoring(false)
    }
  }

  const cancel = () => {
    request.current?.abort()
    request.current = null
    setScoring(false)
  }

  const write = async () => {
    const entry = current
    const previous = entry.letter
    setWriting(true)
    setLetterError(null)
    try {
      const answer = await generateCoverLetter(entry.jobText, entry.result)
      const letter = buildLetter(answer, details.name)
      if (!letter) throw new ApiError({ code: 'AI_BAD_RESPONSE' })
      // The AI reads the whole post, so it can name a job that its first line did not.
      const job = { title: entry.job.title || answer.job_title || '', company: entry.job.company || answer.company_name || '' }
      updateScore(entry.id, { letter, job })
      if (previous) {
        toast({
          tone: 'success', title: 'New version written',
          action: { label: 'Keep the old one', onClick: () => updateScore(entry.id, { letter: previous }) },
        })
      } else {
        requestAnimationFrame(() => letterRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }))
      }
    } catch (err) {
      setLetterError(err)
    } finally {
      setWriting(false)
    }
  }

  // The name is typed once and then belongs in the letter that is open, too.
  const changeDetails = changes => {
    setSavedDetails(all => ({ ...all, ...changes }))
    if (changes.name === undefined || !current?.letter) return
    const letter = current.letter.trimEnd()
    const before = [details.name.trim(), NAME_LINE].find(name => name && letter.endsWith(name))
    if (before) updateScore(current.id, { letter: letter.slice(0, -before.length) + (changes.name.trim() || NAME_LINE) })
  }

  const save = () => {
    const { saved } = add({ ...current.job, score: current.result.fit_score, scoreId: current.id, jobText: current.jobText })
    toast(
      saved
        ? { tone: 'success', title: 'Saved to your applications' }
        : { tone: 'error', title: 'Your browser is out of space', description: 'The job is here until you close this tab. Clear old data in Settings to keep it.' },
    )
  }

  const rename = changes => {
    updateScore(current.id, { job: { ...current.job, ...changes } })
    if (application) update(application.id, changes)
  }

  return (
    <AppPage title="Score a job" description="Paste a job post. Sumud checks it against your documents and tells you honestly how well you fit.">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        <form onSubmit={score} noValidate className="card p-5 md:p-6 lg:sticky lg:top-8">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={`${id}-jd`} className="text-[15px] font-semibold text-fg">Job post</label>
            {draft && (
              <button type="button" className="text-[13.5px] font-medium text-fg-2 underline-offset-4 hover:underline" onClick={() => { setDraft(''); inputRef.current?.focus() }}>
                Clear
              </button>
            )}
          </div>
          <textarea
            id={`${id}-jd`}
            ref={inputRef}
            className="field mt-2 h-[280px] resize-y p-4 leading-relaxed lg:h-[min(46vh,460px)]"
            placeholder="Paste the full text here"
            value={draft}
            onChange={e => {
              setDraft(e.target.value)
              if (inputError) setInputError('')
            }}
            aria-invalid={inputError ? true : undefined}
            aria-describedby={`${id}-hint`}
          />
          <p id={`${id}-hint`} role={inputError ? 'alert' : undefined} className={`mt-2 text-[13.5px] ${inputError ? 'text-brand-red' : 'text-fg-3'}`}>
            {inputError || 'Include the requirements. German posts work too.'}
          </p>
          {session?.demo && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[14px] text-fg-2">Try a sample:</span>
              {JOB_POSTS.map(post => (
                <button key={post.label} type="button" className="pill" onClick={() => { setDraft(post.text); setInputError('') }}>{post.label}</button>
              ))}
            </div>
          )}
          <Button type="submit" size="lg" disabled={scoring} aria-busy={scoring} className="mt-4 w-full">
            {scoring ? <><Spinner /> Scoring…</> : 'Score this job'}
          </Button>
        </form>

        <div ref={resultRef} className="min-w-0 scroll-mt-20 space-y-6">
          {scoring && <Scoring onCancel={cancel} />}
          {scoreError && <ErrorNotice error={scoreError} title="Couldn’t score this job" onRetry={score} />}

          {!scoring && current && (
            <>
              <Button variant="ghost" size="sm" className="-ml-3 !mb-[-8px]" onClick={() => setParams({})}>
                <ArrowLeft aria-hidden="true" /> All scores
              </Button>
              <ScoreResult
                result={current.result}
                title={
                  <span className="flex flex-wrap gap-x-2">
                    <EditableName label="Job title" value={current.job.title} placeholder="Job title" onSave={title => rename({ title })} />
                    <EditableName label="Company" value={current.job.company} placeholder="Company" onSave={company => rename({ company })} />
                  </span>
                }
              >
                {!current.letter && current.result.matching_points.length > 0 && (
                  <Button onClick={write} disabled={writing} aria-busy={writing}>
                    {writing ? <><Spinner /> Writing your letter…</> : <><PenLine aria-hidden="true" /> Write a cover letter</>}
                  </Button>
                )}
                {application ? (
                  <Button variant="secondary" to={`/app/applications?open=${application.id}`}>
                    <BookmarkCheck aria-hidden="true" /> View in applications
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={save}>
                    <BookmarkPlus aria-hidden="true" /> Save to applications
                  </Button>
                )}
              </ScoreResult>
              {letterError && <ErrorNotice error={letterError} title="Couldn’t write the letter" onRetry={write} busy={writing} />}
              {current.letter && (
                <div ref={letterRef} className="scroll-mt-20">
                  <LetterEditor
                    key={current.id}
                    entry={current}
                    onChange={changes => updateScore(current.id, changes)}
                    details={details}
                    onDetails={changeDetails}
                    onRewrite={write}
                    rewriting={writing}
                  />
                </div>
              )}
            </>
          )}

          {!scoring && !current && <EarlierScores scores={scores} />}
        </div>
      </div>
    </AppPage>
  )
}

/** Title and company are guessed from the post, so they can be corrected in place. */
function EditableName({ label, value, placeholder, onSave }) {
  return (
    <input
      aria-label={label}
      key={value}
      defaultValue={value}
      placeholder={placeholder}
      size={Math.min(40, Math.max((value || placeholder).length, 6))}
      onBlur={e => e.target.value.trim() !== value && onSave(e.target.value.trim())}
      onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
      className="-mx-1.5 max-w-full rounded-md bg-transparent px-1.5 text-[15px] text-fg-2 placeholder:text-fg-3 hover:bg-sunken focus:bg-sunken focus-visible:outline-none"
    />
  )
}
