import { useRef } from 'react'
import { Check, FileText, Minus, Quote } from 'lucide-react'
import Reveal from '../../../components/ui/Reveal'
import { Section } from '../../../components/ui/Layout'
import { useInView } from '../../../lib/motion'

/* Every tile shows a small, true piece of the product instead of an icon.
   Copy only claims what the backend actually does (see config/prompts.py). */

function Tile({ title, body, className = '', delay = 0, children }) {
  return (
    <Reveal delay={delay} className={`card flex flex-col overflow-hidden ${className}`}>
      <div className="p-7 pb-0 md:p-8 md:pb-0">
        <h3 className="t-display t-h3">{title}</h3>
        <p className="mt-2 max-w-[44ch] text-[15px] leading-relaxed text-fg-2">{body}</p>
      </div>
      <div className="relative mt-7 flex-1">{children}</div>
    </Reveal>
  )
}

/* The scorer's real rubric, with the score settling into its band. */
const bands = [
  { label: 'Misaligned', range: '0–49', from: 0, to: 50 },
  { label: 'Notable gaps', range: '50–69', from: 50, to: 70 },
  { label: 'Minor gaps', range: '70–89', from: 70, to: 90 },
  { label: 'Full match', range: '90–100', from: 90, to: 100 },
]

function ScorerVisual({ active }) {
  const score = 87
  return (
    <div className="h-full px-7 pb-7 md:px-8 md:pb-8" data-inview={active}>
      <div className="card-sunken flex h-full flex-col p-5 md:p-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="t-label">Fit score</p>
            <p className="tnum mt-1 font-display text-[56px] font-semibold leading-none tracking-[-0.045em] text-fg">
              {score}
              <span className="text-[22px] text-fg-3">/100</span>
            </p>
          </div>
          <span className="chip chip-green stagger-item" style={{ '--d': '900ms' }}>Minor gaps</span>
        </div>

        {/* Rubric bar */}
        <div className="relative mt-6">
          <div className="flex h-2.5 gap-1">
            {bands.map(band => (
              <div
                key={band.label}
                className={`h-full rounded-full ${score >= band.from && score < band.to ? 'bg-brand-green' : 'bg-hairline'}`}
                style={{ flexGrow: band.to - band.from }}
              />
            ))}
          </div>
          {/* Full-width track, so translateX(87%) lands the marker at 87 on the bar. */}
          <div className="rubric-marker pointer-events-none absolute inset-x-0 -top-[5px]" style={{ '--to': `${score}%` }}>
            <div className="h-5 w-[3px] -translate-x-1/2 rounded-full bg-fg shadow-[0_0_0_2px_var(--surface-sunken)]" />
          </div>
          <div className="mt-2 hidden justify-between text-[12px] text-fg-3 sm:flex">
            {bands.map(band => (
              <span key={band.label} className="tnum">{band.range}</span>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className="t-label mb-2.5">Matches</p>
            <ul className="space-y-2 text-[14px] text-fg-2">
              {['React, TypeScript', 'Design systems', 'English C1'].map((item, i) => (
                <li key={item} className="stagger-item flex items-center gap-2" style={{ '--d': `${500 + i * 100}ms` }}>
                  <Check size={14} strokeWidth={2.5} className="text-brand-green" aria-hidden="true" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="t-label mb-2.5">Gaps to address</p>
            <ul className="space-y-2 text-[14px] text-fg-3">
              {['Kubernetes', 'German C1'].map((item, i) => (
                <li key={item} className="stagger-item flex items-center gap-2" style={{ '--d': `${800 + i * 100}ms` }}>
                  <Minus size={14} strokeWidth={2.5} aria-hidden="true" /> {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="stagger-item mt-6 rounded-[14px] bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)] md:mt-auto" style={{ '--d': '1100ms' }}>
          <p className="t-label">Reasoning</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-fg-2">
            Strong frontend match with direct design-system experience. The role asks for C1 German and your
            documents show B2, so address it in the letter.
          </p>
        </div>
      </div>
    </div>
  )
}

function LetterVisual({ active }) {
  return (
    <div className="h-full px-7 pb-7 md:px-8 md:pb-8" data-inview={active}>
      <div className="card-sunken p-5">
        <div className="flex gap-1.5" role="presentation">
          <span className="chip h-7 bg-surface text-[12px] text-fg-3">English</span>
          <span className="lang-active chip h-7 text-[12px]">Deutsch</span>
        </div>
        <p className="mt-4 text-[14px] leading-relaxed text-fg-2">
          <span className="text-fg">Sehr geehrte Damen und Herren,</span>
          <br />
          mit großem Interesse habe ich Ihre Ausschreibung gelesen…
        </p>
        <div className="mt-4 flex items-center gap-2 text-[12.5px] text-fg-3">
          <FileText size={14} aria-hidden="true" /> Edit, then export as PDF
        </div>
      </div>
    </div>
  )
}

function ChatVisual({ active }) {
  return (
    <div className="h-full space-y-2.5 px-7 pb-7 md:px-8 md:pb-8" data-inview={active}>
      <div className="stagger-item ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-fg px-4 py-2.5 text-[14px] text-bg" style={{ '--d': '200ms' }}>
        Which project shows I can lead?
      </div>
      <div className="stagger-item max-w-[92%] rounded-2xl rounded-bl-md bg-sunken px-4 py-3 text-[14px] leading-relaxed text-fg-2" style={{ '--d': '700ms' }}>
        Your design-system migration: you led four engineers and shipped it in two quarters.
        <span className="mt-2.5 flex w-fit items-center gap-1.5 rounded-md bg-surface px-2 py-1 text-[12px] text-fg-3 shadow-[inset_0_0_0_1px_var(--hairline)]">
          <Quote size={11} aria-hidden="true" /> CV_2026.pdf
        </span>
      </div>
    </div>
  )
}

function DocsVisual({ active }) {
  const types = ['PDF', 'DOCX', 'TXT', 'MD']
  return (
    <div className="flex h-full flex-wrap content-start gap-2 px-7 pb-7 md:px-8 md:pb-8" data-inview={active}>
      {types.map((type, i) => (
        <span key={type} className="stagger-item chip h-9 bg-surface px-3.5 font-medium text-fg shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-xs)]" style={{ '--d': `${200 + i * 80}ms` }}>
          <FileText size={14} className="text-brand-red" aria-hidden="true" /> .{type.toLowerCase()}
        </span>
      ))}
      <span className="stagger-item chip h-9 px-3.5" style={{ '--d': '600ms' }}>
        Duplicate skipped
      </span>
    </div>
  )
}

function PreferencesVisual({ active }) {
  const prefs = ['Hybrid or remote', 'Berlin', 'Full-time', 'Frontend', 'No agencies']
  return (
    <div className="flex h-full flex-wrap content-start gap-2 px-7 pb-7 md:px-8 md:pb-8" data-inview={active}>
      {prefs.map((pref, i) => (
        <span key={pref} className="stagger-item chip chip-green h-9 px-3.5" style={{ '--d': `${200 + i * 80}ms` }}>
          {pref}
        </span>
      ))}
    </div>
  )
}

export default function Features() {
  const gridRef = useRef(null)
  const active = useInView(gridRef, { once: true, threshold: 0.15 })

  return (
    <Section
      id="features"
      label="Product"
      title="Everything an application needs, from one source of truth."
      intro="One upload powers scoring, writing and answers. The more you add, the sharper it gets."
      className="bg-sunken"
    >
      <div ref={gridRef} className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-6">
        <Tile
          className="md:col-span-2 lg:col-span-4 lg:row-span-2"
          title="An honest fit score, not a pep talk"
          body="Paste any job post. Sumud scores it against a fixed rubric and only counts a skill if it is actually in your documents. Gaps are listed, not hidden."
        >
          <ScorerVisual active={active} />
        </Tile>
        <Tile
          className="lg:col-span-2"
          delay={60}
          title="Letters in the right register"
          body="A German job post gets a German-standard letter. You edit it, then export a PDF."
        >
          <LetterVisual active={active} />
        </Tile>
        <Tile
          className="lg:col-span-2"
          delay={120}
          title="Ask your own career"
          body="Chat answers come from your files and name the document they came from."
        >
          <ChatVisual active={active} />
        </Tile>
        <Tile
          className="lg:col-span-3"
          delay={60}
          title="Upload what you already have"
          body="CVs, old letters, project write-ups, certificates. The same file is never stored twice."
        >
          <DocsVisual active={active} />
        </Tile>
        <Tile
          className="lg:col-span-3"
          delay={120}
          title="Preferences, set once"
          body="Tell Sumud what you want from a job. It is weighed in every score automatically."
        >
          <PreferencesVisual active={active} />
        </Tile>
      </div>
    </Section>
  )
}
