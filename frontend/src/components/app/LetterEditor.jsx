import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import Button from '../ui/Button'
import { Spinner } from './AppPage'
import LetterDesign from './LetterDesign'
import { useToast } from './toast-context'
import { NAME_LINE, defaultSubject, isGermanLetter } from '../../lib/letter'
import { templateFor } from '../../lib/letterTemplates'

/** The PDF library is large (~400 KB), so it loads on first use, and again after a failure. */
let loadingKit
const loadKit = () => (loadingKit ??= import('../../utils/letterPdf').catch(err => {
  loadingKit = undefined
  throw err
}))

/**
 * One letter: its text, how it looks, and the PDF. Everything saves as it changes.
 * entry: a score with { letter, job, subject?, to? }; onChange(changes) updates it.
 */
export default function LetterEditor({ entry, onChange, details, onDetails, onRewrite, rewriting }) {
  const id = useId()
  const { toast } = useToast()
  const areaRef = useRef(null)
  const [view, setView] = useState('text')
  const [kit, setKit] = useState(null)
  const [loading, setLoading] = useState(false)

  const { letter: text, job } = entry
  const german = isGermanLetter(text)
  const subject = entry.subject ?? defaultSubject(job.title, german)
  const to = entry.to ?? job.company
  const template = templateFor(details, german)
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const unnamed = text.includes(NAME_LINE)

  const layout = useMemo(
    () => (kit && view === 'design' ? kit.layoutLetter({ text, subject, to }, details, template) : null),
    [kit, view, text, subject, to, details, template],
  )

  // Grow with the text, so there is never a scrollbar inside the page.
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text, view])

  const withKit = async action => {
    setLoading(true)
    try {
      const loaded = await loadKit()
      setKit(loaded)
      action?.(loaded)
    } catch (err) {
      console.error(err)
      setView('text')
      toast({ tone: 'error', title: 'Couldn’t prepare the PDF', description: 'Check your connection and try again. You can copy the text in the meantime.' })
    } finally {
      setLoading(false)
    }
  }

  const showDesign = () => {
    setView('design')
    if (!kit) withKit()
  }

  const download = () => withKit(({ layoutLetter, downloadLetter }) => {
    const result = layoutLetter({ text, subject, to }, details, template)
    downloadLetter(result, job.company)
    if (!result.complete) toast({ tone: 'info', title: 'Check the PDF before you send it', description: 'It can’t show some of the characters in your letter, so they were replaced. Copying the text into your own document keeps them.' })
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast({ tone: 'success', title: 'Letter copied' })
    } catch {
      areaRef.current?.select()
      toast({ tone: 'error', title: 'Your browser blocked copying', description: view === 'text' ? 'The text is selected. Press Ctrl or ⌘ and C.' : 'Open the Text tab and copy it from there.' })
    }
  }

  return (
    <section aria-labelledby={`${id}-title`} className="result-in card p-5 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div>
          <h2 id={`${id}-title`} className="t-display t-h3">Cover letter</h2>
          <p className="tnum mt-0.5 text-[13.5px] text-fg-3">{words} words, edits are saved</p>
        </div>
        <div role="group" aria-label="Show" className="flex gap-2">
          <button type="button" className="pill" aria-pressed={view === 'text'} onClick={() => setView('text')}>Text</button>
          <button type="button" className="pill" aria-pressed={view === 'design'} onClick={showDesign}>Design</button>
        </div>
      </div>

      {view === 'text' && (
        <>
          <label htmlFor={`${id}-text`} className="sr-only">Cover letter text</label>
          <textarea
            id={`${id}-text`}
            ref={areaRef}
            className="field mt-4 min-h-[360px] resize-none overflow-hidden p-5 text-[16px] leading-[1.7] md:p-7"
            value={text}
            onChange={e => onChange({ letter: e.target.value })}
            aria-describedby={unnamed ? `${id}-name` : undefined}
          />
          {unnamed && (
            <p id={`${id}-name`} className="mt-3 text-[14px] text-fg-2">
              Replace <span className="font-semibold text-fg">{NAME_LINE}</span> with your name, or{' '}
              <button type="button" className="font-semibold text-fg underline underline-offset-4" onClick={showDesign}>add it once under Design</button>{' '}
              and every letter will use it.
            </p>
          )}
        </>
      )}

      {view === 'design' && (layout ? (
        <LetterDesign
          kit={kit} layout={layout} template={template} details={details} onDetails={onDetails}
          to={to} onTo={value => onChange({ to: value })} subject={subject} onSubject={value => onChange({ subject: value })}
        />
      ) : (
        <div className="mt-5" role="status" aria-label="Loading the designs">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="skeleton aspect-[3/5]" />)}</div>
        </div>
      ))}

      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={download} disabled={loading || !words} aria-busy={loading}>
          {loading ? <Spinner /> : <Download aria-hidden="true" />} Download PDF
        </Button>
        <Button variant="secondary" onClick={copy} disabled={!words}>
          <Copy aria-hidden="true" /> Copy text
        </Button>
        <Button variant="ghost" onClick={onRewrite} disabled={rewriting} aria-busy={rewriting}>
          {rewriting ? <Spinner /> : <RefreshCw aria-hidden="true" />} Write a new version
        </Button>
      </div>
    </section>
  )
}
