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

const scenes = {
  'Inside Sumud': InsideScene,
  'Cover letters': LettersScene,
  'Job search': SearchScene,
}

/** `featured` posts get the olive branch; the rest are drawn from their category. */
export default function PostCover({ category, featured = false, className = '' }) {
  const Scene = featured ? OriginScene : (scenes[category] ?? InsideScene)
  return (
    <div className={`overflow-hidden rounded-[var(--r-lg)] ${className}`} aria-hidden="true">
      <Scene />
    </div>
  )
}
