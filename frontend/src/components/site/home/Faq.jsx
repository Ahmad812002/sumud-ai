import { Plus } from 'lucide-react'
import { Section } from '../../ui/Layout'

/* Native <details>: keyboard, screen readers and find-in-page work for free.
   The open/close height animation is CSS-only (see .faq-item in site.css). */

const faqs = [
  {
    q: 'Is Sumud free?',
    a: 'Sumud is open source under the MIT license. You can run it yourself today with your own API keys.',
  },
  {
    q: 'What can I upload?',
    a: 'PDF, Word (.docx), plain text and Markdown files. CVs, old cover letters, project write-ups and certificates all help. If you upload the same file twice, it is only stored once.',
  },
  {
    q: 'How is the fit score calculated?',
    a: '90 to 100 means you meet every requirement, 70 to 89 means one or two minor gaps, 50 to 69 means notable gaps, and below 50 means a real mismatch. A skill only counts if it is explicitly in your documents; related skills are not assumed.',
  },
  {
    q: 'Will my cover letter sound like AI?',
    a: 'It is written from your own experience and the job’s requirements, not from a template. You always get an editable draft before exporting it as a PDF.',
  },
  {
    q: 'Does it work for jobs in German?',
    a: 'Sumud writes the letter in German when the post is in German. Finding the right parts of your documents works best in English for now, so a German post can score lower than it should.',
  },
  {
    q: 'Where do my documents go?',
    a: 'Your documents are split into small pieces and stored in a vector database. Nomic turns those pieces into something searchable, and Google Gemini reads the few that matter for each score, letter or answer. This early version keeps all accounts in one shared store, so use sample files for now or run Sumud yourself.',
  },
]

export default function Faq() {
  return (
    <Section id="faq" align="center" title="Good questions" className="border-t border-hairline">
      <div className="mx-auto max-w-[760px] md:-mt-4">
        {faqs.map(({ q, a }) => (
          <details key={q} className="faq-item group border-b border-hairline">
            <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold text-fg [&::-webkit-details-marker]:hidden">
              {q}
              <span className="faq-icon grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]">
                <Plus size={16} aria-hidden="true" />
              </span>
            </summary>
            <p className="max-w-[64ch] pb-6 pr-14 text-[15px] leading-relaxed text-fg-2">{a}</p>
          </details>
        ))}
      </div>
    </Section>
  )
}
