import { useEffect, useId, useRef, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import Button from '../ui/Button'
import { Spinner } from './AppPage'
import { useToast } from './toast-context'
import { NAME_LINE } from '../../lib/letter'

/** The letter, editable and saved as you type (through onChange). */
export default function LetterEditor({ value, onChange, onRewrite, rewriting, company }) {
  const id = useId()
  const { toast } = useToast()
  const areaRef = useRef(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  const words = value.trim() ? value.trim().split(/\s+/).length : 0

  // Grow with the text, so there is never a scrollbar inside the page.
  useEffect(() => {
    const el = areaRef.current
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast({ tone: 'success', title: 'Letter copied' })
    } catch {
      areaRef.current.select()
      toast({ tone: 'error', title: 'Your browser blocked copying', description: 'The text is selected. Press Ctrl or ⌘ and C.' })
    }
  }

  // The PDF library is large (~400 KB), so it loads only when someone downloads.
  const download = async () => {
    setPdfLoading(true)
    try {
      const { downloadLetter } = await import('../../utils/generatePDF')
      const { complete } = downloadLetter(value, company)
      if (!complete) toast({ tone: 'info', title: 'Check the PDF before you send it', description: 'It can’t show some of the characters in your letter. Copying the text into your own document keeps them all.' })
    } catch (err) {
      console.error(err)
      toast({ tone: 'error', title: 'Couldn’t create the PDF', description: 'Copy the text instead, or try again.' })
    } finally {
      setPdfLoading(false)
    }
  }

  return (
    <section aria-labelledby={`${id}-title`} className="result-in card p-6 md:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-title`} className="t-display t-h3">Cover letter</h2>
        <p className="tnum text-[13.5px] text-fg-3">{words} words, edits are saved</p>
      </div>
      <label htmlFor={`${id}-text`} className="sr-only">Cover letter text</label>
      <textarea
        id={`${id}-text`}
        ref={areaRef}
        className="field mt-4 min-h-[360px] resize-none overflow-hidden p-5 text-[16px] leading-[1.7] md:p-7"
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-describedby={value.includes(NAME_LINE) ? `${id}-name` : undefined}
      />
      {value.includes(NAME_LINE) && (
        <p id={`${id}-name`} className="mt-3 text-[14px] text-fg-2">
          Replace <span className="font-semibold text-fg">{NAME_LINE}</span> at the end with your own name before you send it.
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={download} disabled={pdfLoading || !words} aria-busy={pdfLoading}>
          {pdfLoading ? <Spinner /> : <Download aria-hidden="true" />} Download PDF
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
