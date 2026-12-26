import { Check, FileText, PenLine } from 'lucide-react'
import OliveBranch from '../../olive/OliveBranch'

/*
 * Covers are drawn, not photographed: each category gets a small scene made of
 * the same product objects as the landing page, so the blog looks like Sumud
 * without needing stock images. Objects lift a little when the parent card
 * (.group) is hovered.
 */

const lift = 'step-obj group-hover:-translate-y-1.5'

function InsideScene() {
  return (
    <div className="relative h-full w-full bg-band">
      <div className="hero-backdrop inset-0 opacity-60 [background-image:radial-gradient(color-mix(in_srgb,var(--on-band)_22%,transparent)_1px,transparent_1px)]" />
      {/* Centred by a grid wrapper: translate utilities would fight the hover lift. */}
      <div className="absolute inset-0 grid place-items-center">
      <div className={`w-[46%] min-w-[150px] rounded-2xl bg-surface p-4 shadow-[var(--elev-lg)] ${lift}`}>
        <div className="flex items-center justify-between">
          <span className="tnum font-display text-[clamp(22px,3.2vw,34px)] font-semibold leading-none tracking-[-0.04em] text-fg">87</span>
          <span className="chip chip-green h-6 text-[11px]">
            Minor gaps
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken">
          <div className="h-full w-[87%] rounded-full bg-brand-green" />
        </div>
      </div>
      </div>
      <span className={`chip absolute left-[10%] top-[18%] h-7 bg-on-band/15 text-[11px] text-on-band ${lift}`} style={{ transitionDelay: '40ms' }}>
        <FileText size={11} aria-hidden="true" /> CV.pdf
      </span>
      <span className={`chip absolute bottom-[16%] right-[10%] h-7 bg-on-band/15 text-[11px] text-on-band ${lift}`} style={{ transitionDelay: '80ms' }}>
        <Check size={11} aria-hidden="true" /> 8 matches
      </span>
    </div>
  )
}

function OriginScene() {
  return (
    <div className="relative h-full w-full bg-brand-green-soft">
      <OliveBranch
        viewBox="0 0 400 250"
        curve={[[430, -10], [330, 60], [210, 70], [40, 205]]}
        twigs={12}
        size={46}
        reach={96}
        thick={8}
        olives={4}
        seed={12}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  )
}

function LettersScene() {
  return (
    <div className="relative h-full w-full bg-brand-red-soft">
      <div className={`absolute left-1/2 top-[18%] w-[52%] min-w-[160px] -translate-x-1/2 -rotate-2 rounded-xl bg-surface p-4 shadow-[var(--elev-md)] ${lift}`}>
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-brand-red">
          <PenLine size={11} aria-hidden="true" /> Cover letter
        </div>
        <div className="mt-3 space-y-1.5" aria-hidden="true">
          <div className="h-1.5 w-[40%] rounded-full bg-fg/80" />
          <div className="h-1.5 w-full rounded-full bg-sunken" />
          <div className="h-1.5 w-[92%] rounded-full bg-sunken" />
          <div className="h-1.5 w-[70%] rounded-full bg-sunken" />
        </div>
      </div>
    </div>
  )
}

function SearchScene() {
  return (
    <div className="relative grid h-full w-full place-items-center bg-brand-green-soft">
      <div className={`flex flex-col gap-2 ${lift}`}>
        {['Frontend · Berlin', 'Product designer · Remote', 'Data analyst · Hybrid'].map((job, i) => (
          <span
            key={job}
            className="chip h-8 bg-surface px-3 text-[12px] text-fg shadow-[var(--elev-sm)]"
            style={{ marginLeft: `${i * 18}px` }}
          >
            {job}
          </span>
        ))}
      </div>
    </div>
  )
}

/** A job post with the lines that matter marked. */
function HighlightScene() {
  const lines = [['w-[62%]', true], ['w-[88%]', false], ['w-[74%]', false], ['w-[80%]', true], ['w-[66%]', false], ['w-[52%]', true]]
  return (
    <div className="relative grid h-full w-full place-items-center bg-brand-green-soft">
      <div className={`w-[56%] min-w-[170px] rounded-xl bg-surface p-5 shadow-[var(--elev-md)] ${lift}`}>
        <div className="h-2.5 w-[46%] rounded-full bg-fg/80" />
        <div className="mt-4 space-y-2">
          {lines.map(([width, marked], i) => (
            <div key={i} className="flex items-center gap-2">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${marked ? 'bg-brand-green' : 'bg-hairline'}`} />
              <span className={`rounded-full ${width} ${marked ? 'h-2.5 bg-brand-green/35' : 'h-1.5 bg-sunken'}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Two weeks on a calendar: the day you applied and the day to write again. */
function CalendarScene() {
  return (
    <div className="relative grid h-full w-full place-items-center bg-sunken">
      <div className={`w-[58%] min-w-[180px] rounded-xl bg-surface p-4 shadow-[var(--elev-md)] ${lift}`}>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 21 }, (_, day) => (
            <span
              key={day}
              className={`tnum grid aspect-square place-items-center rounded-md text-[clamp(9px,1.1vw,12px)] ${
                day === 1 ? 'bg-fg font-semibold text-bg' : day === 11 ? 'bg-brand-green font-semibold text-bg' : 'text-fg-3'}`}
            >
              {day + 1}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** A letter folded for a window envelope. */
function EnvelopeScene() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-brand-red-soft">
      <div className={`absolute left-1/2 top-[12%] h-[70%] w-[44%] min-w-[140px] -translate-x-1/2 rounded-t-lg bg-surface p-4 shadow-[var(--elev-sm)] ${lift}`}>
        <div className="h-2 w-[38%] rounded-full bg-fg/80" />
        <div className="mt-3 h-1.5 w-[54%] rounded-full bg-brand-red/60" />
        <div className="mt-2 space-y-1.5">{['w-full', 'w-[92%]', 'w-[70%]'].map(w => <div key={w} className={`h-1.5 rounded-full bg-sunken ${w}`} />)}</div>
      </div>
      <div className="absolute inset-x-[18%] bottom-0 h-[50%] rounded-t-xl bg-surface shadow-[var(--elev-md)]">
        <div className="ml-[9%] mt-[9%] w-[42%] rounded-md bg-sunken p-2.5">
          <p className="font-display text-[clamp(9px,1.1vw,12px)] font-semibold leading-snug text-fg">Nordwind GmbH<br />Hafenstraße 3<br />20457 Hamburg</p>
        </div>
      </div>
    </div>
  )
}

const scenes = {
  score: InsideScene, branch: OriginScene, letter: LettersScene, jobs: SearchScene,
  highlight: HighlightScene, calendar: CalendarScene, envelope: EnvelopeScene,
}
const byCategory = { 'Inside Sumud': 'score', 'Cover letters': 'letter', 'Job search': 'jobs' }

/** The scene a post asks for with `cover`, or the usual one for its category. */
export default function PostCover({ post, className = '' }) {
  const Scene = scenes[post.cover] ?? scenes[byCategory[post.category]] ?? InsideScene
  return (
    <div className={`overflow-hidden rounded-[var(--r-lg)] ${className}`} aria-hidden="true">
      <Scene />
    </div>
  )
}
