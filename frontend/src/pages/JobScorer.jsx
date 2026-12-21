import { useId, useRef, useState } from 'react'
import { scrollBehavior } from '../lib/motion'
import { Check, Copy, Download, Minus, PenLine, Sparkle } from 'lucide-react'
import { scoreJob, generateCoverLetter } from '../services/api'
import AppPage, { Spinner } from '../components/app/AppPage'
import Button from '../components/ui/Button'
import ScoreRing from '../components/ui/ScoreRing'
import { useToast } from '../components/app/toast-context'
import { scoreTone } from '../lib/score'

const MIN_LENGTH = 50

/** The backend's error detail when it sent one, otherwise a plain fallback. */
const errorDetail = (err, fallback) =>
  err.response?.data?.detail ?? (err.response ? fallback : 'Can’t reach the Sumud server. Check that the backend is running.')

function ResultSkeleton() {
  return (
    <div className="card mt-6 p-6 md:p-8" aria-hidden="true">
      <div className="flex items-center gap-6">
        <div className="skeleton h-[104px] w-[104px] rounded-full" />
        <div className="flex-1 space-y-3">
          <div className="skeleton h-6 w-40" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-3/4" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {[0, 1].map(i => (
          <div key={i} className="space-y-2.5">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-5/6" />
          </div>
        ))}
      </div>
    </div>
  )
}

function PointList({ title, items, tone }) {
  if (!items?.length) return null
  const good = tone === 'good'
  return (
    <div>
      <h3 className="t-label mb-3">{title}</h3>
      <ul className="space-y-2.5">
        {items.map((item, i) => (
          <li key={i} className={`flex items-start gap-2.5 text-[15px] leading-relaxed ${good ? 'text-fg' : 'text-fg-2'}`}>
            <span
              className={`mt-[5px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full ${good ? 'bg-brand-green-soft text-brand-green' : 'bg-sunken text-fg-3'}`}
              aria-hidden="true"
            >
              {good ? <Check size={11} strokeWidth={3} /> : <Minus size={11} strokeWidth={3} />}
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function JobScorer() {
  const id = useId()
  const { toast } = useToast()
  const inputRef = useRef(null)
  const letterRef = useRef(null)

  const [jobDescription, setJobDescription] = useState('')
  const [inputError, setInputError] = useState('')
  const [scorerResult, setScorerResult] = useState(null)
  const [coverLetter, setCoverLetter] = useState(null)
  const [loadingScore, setLoadingScore] = useState(false)
  const [loadingCover, setLoadingCover] = useState(false)
  const [editableLetter, setEditableLetter] = useState('')

  const handleScore = async e => {
    e?.preventDefault()
    if (jobDescription.trim().length < MIN_LENGTH) {
      setInputError('Paste the full job post, including requirements and responsibilities.')
      inputRef.current?.focus()
      return
    }
    try {
      setLoadingScore(true)
      setScorerResult(null)
      setCoverLetter(null)
      const res = await scoreJob(jobDescription)
      setScorerResult(res.data)
    } catch (err) {
      console.error(err)
      toast({ tone: 'error', title: 'Scoring failed', description: errorDetail(err, 'Something went wrong while scoring. Try again.') })
    } finally {
      setLoadingScore(false)
    }
  }

  const handleGenerateCoverLetter = async () => {
    try {
      setLoadingCover(true)
      // The scorer returns profile chunks as objects; the letter endpoint expects one text block.
      const documents = scorerResult.profile_chunks.map(item => item.document).join('\n\n')

      const res = await generateCoverLetter(
        jobDescription,
        scorerResult.fit_category,
        scorerResult.matching_points,
        scorerResult.soft_skills,
        scorerResult.gaps,
        documents,
        scorerResult.reasoning,
      )

      const letter = res.data
      setCoverLetter(letter)
      setEditableLetter(`${letter.opening}\n\n${letter.middle}\n\n${letter.soft_skills}\n\n${letter.closing}`)
      requestAnimationFrame(() => letterRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }))
    } catch (err) {
      console.error(err)
      toast({ tone: 'error', title: 'Couldn’t write the cover letter', description: errorDetail(err, 'Try again in a moment.') })
    } finally {
      setLoadingCover(false)
    }
  }

  // The PDF library is large (~400 KB), so it loads only when someone downloads.
  const [pdfLoading, setPdfLoading] = useState(false)
  const downloadPdf = async () => {
    setPdfLoading(true)
    try {
      const { generateCoverLetterPDF } = await import('../utils/generatePDF.js')
      generateCoverLetterPDF(editableLetter, jobDescription)
    } catch (err) {
      console.error(err)
      toast({ tone: 'error', title: 'Couldn’t create the PDF', description: 'Copy the text instead, or try again.' })
    } finally {
      setPdfLoading(false)
    }
  }

  const copyLetter = async () => {
    try {
      await navigator.clipboard.writeText(editableLetter)
      toast({ tone: 'success', title: 'Cover letter copied' })
    } catch {
      toast({ tone: 'error', title: 'Couldn’t copy', description: 'Select the text and copy it manually.' })
    }
  }

  const score = scorerResult ? Number(scorerResult.fit_score) || 0 : 0

  return (
    <AppPage title="Job Scorer" description="Paste a job post. Sumud checks it against your documents and tells you honestly how well you fit.">
      <form onSubmit={handleScore} noValidate className="card p-5 md:p-7">
        <div className="flex items-baseline justify-between">
          <label htmlFor={`${id}-jd`} className="text-[15px] font-semibold text-fg">Job description</label>
          <span className="tnum text-[12.5px] text-fg-3" aria-hidden="true">{jobDescription.length.toLocaleString()} characters</span>
        </div>
        <textarea
          id={`${id}-jd`}
          ref={inputRef}
          className="field mt-2 min-h-[240px] resize-y p-4 leading-relaxed"
          placeholder="Paste the full job post here…"
          value={jobDescription}
          onChange={e => {
            setJobDescription(e.target.value)
            if (inputError) setInputError('')
          }}
          aria-invalid={Boolean(inputError)}
          aria-describedby={`${id}-jd-hint`}
        />
        <p id={`${id}-jd-hint`} role={inputError ? 'alert' : undefined} className={`mt-2 text-[13.5px] ${inputError ? 'text-brand-red' : 'text-fg-3'}`}>
          {inputError || 'Include requirements, responsibilities and location for the most accurate score.'}
        </p>
        <div className="mt-5 flex justify-end">
          <Button type="submit" size="lg" disabled={loadingScore} aria-busy={loadingScore} className="w-full sm:w-auto">
            {loadingScore ? <><Spinner /> Scoring…</> : 'Score this job'}
          </Button>
        </div>
      </form>

      {loadingScore && <ResultSkeleton />}

      {scorerResult && (
        <section aria-label="Fit result" className="result-in card mt-6 p-6 md:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ScoreRing score={score} active size={104} stroke={8} tone={scoreTone(score)} />
            <div className="min-w-0">
              <p className="t-label">Fit category</p>
              <p className="t-display mt-1 text-[24px] leading-tight">{scorerResult.fit_category}</p>
              <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-fg-2">{scorerResult.reasoning}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-8 border-t border-hairline pt-8 md:grid-cols-2">
            <PointList title="Why you match" items={scorerResult.matching_points} tone="good" />
            <PointList title="Gaps to address" items={scorerResult.gaps} />
          </div>

          {scorerResult.soft_skills?.length > 0 && (
            <div className="mt-8">
              <h3 className="t-label mb-3">Soft skills that stand out</h3>
              <ul className="flex flex-wrap gap-2">
                {scorerResult.soft_skills.map((skill, i) => (
                  <li key={i} className="chip">
                    <Sparkle size={12} aria-hidden="true" /> {skill}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-[var(--r-md)] bg-sunken p-5 sm:flex-row sm:items-center">
            <p className="text-[15px] text-fg-2">
              <span className="font-semibold text-fg">Next:</span> a cover letter built from these strengths.
            </p>
            <Button onClick={handleGenerateCoverLetter} disabled={loadingCover} aria-busy={loadingCover} className="w-full sm:w-auto">
              {loadingCover ? <><Spinner /> Writing…</> : <><PenLine aria-hidden="true" /> Write cover letter</>}
            </Button>
          </div>
        </section>
      )}

      {coverLetter && (
        <section ref={letterRef} aria-labelledby={`${id}-letter`} className="result-in card mt-6 scroll-mt-24 p-6 md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id={`${id}-letter`} className="t-display t-h3">Cover letter</h2>
            <span className="text-[13px] text-fg-3">Edit freely before you send it</span>
          </div>
          <label htmlFor={`${id}-letter-text`} className="sr-only">Cover letter text</label>
          <textarea
            id={`${id}-letter-text`}
            className="field mt-4 min-h-[420px] resize-y p-5 text-[15.5px] leading-[1.7]"
            value={editableLetter}
            onChange={e => setEditableLetter(e.target.value)}
          />
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={copyLetter}>
              <Copy aria-hidden="true" /> Copy text
            </Button>
            <Button onClick={downloadPdf} disabled={pdfLoading} aria-busy={pdfLoading}>
              {pdfLoading ? <Spinner /> : <Download aria-hidden="true" />} Download PDF
            </Button>
          </div>
        </section>
      )}
    </AppPage>
  )
}
