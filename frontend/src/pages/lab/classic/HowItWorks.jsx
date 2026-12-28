import { FileText, Check } from 'lucide-react'
import Reveal from '../../../components/ui/Reveal'
import { Section } from '../../../components/ui/Layout'

/* Each step gets a small object that shows the step instead of an icon.
   On hover (mouse only) the object does the thing the step describes. */

function FeedObject() {
  // At rest the files sit in a loose stack; on hover they fan out so each name is readable.
  const files = [
    { name: 'CV_2026.pdf', rest: '-rotate-[8deg] -translate-x-4 translate-y-3', hover: 'group-hover:-rotate-[6deg] group-hover:-translate-x-[86px] group-hover:translate-y-6' },
    { name: 'Letters.docx', rest: 'rotate-[5deg] translate-x-4 -translate-y-3', hover: 'group-hover:rotate-[4deg] group-hover:translate-x-[86px] group-hover:-translate-y-6' },
    { name: 'Portfolio.md', rest: '', hover: 'group-hover:-translate-y-1' },
  ]
  return (
    <div className="relative h-full w-full">
      {files.map(file => (
        <div
          key={file.name}
          className={`step-obj absolute left-1/2 top-1/2 -ml-[75px] -mt-[24px] flex h-12 w-[150px] items-center gap-2.5 rounded-xl bg-surface px-3 shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-sm)] ${file.rest} ${file.hover}`}
        >
          <FileText size={16} className="text-brand-red" aria-hidden="true" />
          <span className="text-[13px] font-medium text-fg">{file.name}</span>
        </div>
      ))}
    </div>
  )
}

function LearnObject() {
  // A grid of "chunks" of your story; on hover the ones relevant to a job light up.
  const lit = new Set([2, 7, 9, 14, 16])
  return (
    <div className="grid h-full place-items-center">
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className={`step-obj h-6 w-6 rounded-md ${
              lit.has(i)
                ? 'bg-hairline group-hover:scale-110 group-hover:bg-brand-green'
                : 'bg-hairline'
            }`}
            style={{ transitionDelay: lit.has(i) ? `${i * 18}ms` : undefined }}
          />
        ))}
      </div>
    </div>
  )
}

function ApplyObject() {
  return (
    <div className="grid h-full place-items-center">
      <div className="step-obj w-[200px] rounded-xl bg-surface p-3.5 shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-sm)] group-hover:-translate-y-1.5 group-hover:shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-md)]">
        <div className="flex items-baseline justify-between">
          <span className="tnum font-display text-[30px] font-semibold tracking-[-0.04em] text-fg">87</span>
          <span className="chip chip-green h-6 text-[12px]">Strong fit</span>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[12.5px] text-fg-2">
          <span className="grid h-4 w-4 place-items-center rounded-full bg-brand-green text-bg">
            <Check size={10} strokeWidth={3} aria-hidden="true" />
          </span>
          Cover letter ready
        </div>
      </div>
    </div>
  )
}

const steps = [
  {
    title: 'Give it your story, once',
    body: 'Upload your CV, past cover letters and projects. PDF, Word, Markdown or plain text.',
    Visual: FeedObject,
  },
  {
    title: 'It learns what makes you, you',
    body: 'Your documents are split into small pieces and indexed, so every answer is grounded in your own experience.',
    Visual: LearnObject,
  },
  {
    title: 'Apply with a score and a letter',
    body: 'Paste any job post. Get an honest fit score, the gaps to address, and a letter you can edit and send.',
    Visual: ApplyObject,
  },
]

export default function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      label="How it works"
      title="Three steps. Then it keeps up with you."
      intro="No prompts to write and no profile forms. Sumud works from the documents you already have."
    >
      <ol className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
        {steps.map(({ title, body, Visual }, index) => (
          <Reveal as="li" key={title} delay={index * 60} className="group">
            <div className="card-sunken h-[220px] overflow-hidden">
              <Visual />
            </div>
            <div className="mt-6 flex gap-4 pr-4">
              <span className="tnum mt-0.5 text-[14px] font-semibold text-fg-3">{index + 1}</span>
              <div>
                <h3 className="t-display t-h3">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{body}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </ol>
    </Section>
  )
}
