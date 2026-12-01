import { useRef } from 'react'
import { Check, FileText, MapPin, Minus, PenLine, Sparkle } from 'lucide-react'
import ScoreRing from './ScoreRing'
import { useInView, usePointerParallax, useTypewriter } from './motion'

/**
 * A floating object: three nested layers so transforms never fight.
 * outer: pointer parallax (--depth), middle: one-time entrance, inner: idle bob.
 */
function Floater({ className = '', depth = 12, enter = 400, bob = {}, children }) {
  return (
    <div className={`float-obj ${className}`} style={{ '--depth': depth }}>
      <div className="float-enter" style={{ '--enter-delay': `${enter}ms` }}>
        <div
          className="float-bob"
          style={{ '--bob-dur': bob.dur, '--bob-delay': bob.delay, '--bob-amp': bob.amp, '--bob-rot': bob.rot }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

const strengths = ['4 years of React and TypeScript', 'Led a design-system migration', 'Fluent English, B2 German']
const letter = 'Dear Northwind team, three years ago I rebuilt a checkout flow that 40,000 people use every week…'

/** The product, explained by showing it: a job gets scored and a letter starts writing itself. */
function FitCard({ active }) {
  return (
    <div className="float-card w-[340px] p-5 text-left sm:w-[380px] sm:p-6" data-inview={active}>
      <div className="flex items-center justify-between">
        <span className="t-label">Job fit</span>
        <span className="chip chip-green stagger-item" style={{ '--d': '1500ms' }}>
          <Sparkle size={12} aria-hidden="true" /> Strong fit
        </span>
      </div>

      <div className="mt-4 flex items-center gap-5">
        <ScoreRing score={87} active={active} />
        <div className="min-w-0">
          <p className="font-display text-[19px] font-semibold leading-tight tracking-[-0.02em] text-fg">Frontend Engineer</p>
          <p className="mt-1 text-[13px] text-fg-3">Northwind · Berlin · Hybrid</p>
        </div>
      </div>

      <div className="mt-5 border-t border-hairline pt-4">
        <p className="t-label mb-3">Why you match</p>
        <ul className="space-y-2.5">
          {strengths.map((item, i) => (
            <li key={item} className="stagger-item flex items-start gap-2.5 text-[14px] text-fg-2" style={{ '--d': `${900 + i * 120}ms` }}>
              <span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-green-soft text-brand-green">
                <Check size={11} strokeWidth={3} aria-hidden="true" />
              </span>
              {item}
            </li>
          ))}
          <li className="stagger-item flex items-start gap-2.5 text-[14px] text-fg-3" style={{ '--d': '1260ms' }}>
            <span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-sunken text-fg-3">
              <Minus size={11} strokeWidth={3} aria-hidden="true" />
            </span>
            No production Kubernetes yet
          </li>
        </ul>
      </div>

      <div className="mt-5 flex h-11 items-center justify-center gap-2 rounded-[var(--r-md)] bg-fg text-[15px] font-[550] text-white">
        <PenLine size={16} aria-hidden="true" /> Draft cover letter
      </div>
    </div>
  )
}

export default function HeroStage({ areaRef }) {
  const stageRef = useRef(null)
  const inView = useInView(stageRef, { threshold: 0.25 })
  const seen = useInView(stageRef, { once: true, threshold: 0.35 })
  const typed = useTypewriter(letter, seen)
  usePointerParallax(areaRef, stageRef)

  return (
    <div
      ref={stageRef}
      className="hero-stage mx-auto mt-14 w-full max-w-[1120px] md:mt-20 md:h-[620px]"
      data-paused={!inView}
      role="img"
      aria-label="Preview of Sumud: a Frontend Engineer job scored 87 out of 100, a strong fit, with the matching strengths listed and a cover letter being drafted."
    >
      <div className="hero-backdrop" />

      {/* Centre: the product. Static position on mobile, floating on desktop. */}
      <Floater className="relative mx-auto w-fit md:absolute md:left-1/2 md:top-6 md:-translate-x-1/2" depth={6} enter={250} bob={{ dur: '9s', amp: '4px', rot: '0deg' }}>
        <FitCard active={seen} />
      </Floater>

      {/* Your documents, already indexed */}
      <Floater className="hidden md:block md:left-[2%] md:top-[70px]" depth={24} enter={500} bob={{ dur: '7s', rot: '-1.2deg' }}>
        <div className="float-card w-[232px] p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-brand-red-soft text-brand-red">
              <FileText size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[14px] font-semibold text-fg">CV_2026.pdf</p>
              <p className="text-[12px] text-fg-3">Indexed · 14 sections</p>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken">
            <div className="h-full w-full rounded-full bg-brand-green" />
          </div>
        </div>
      </Floater>

      <Floater className="hidden md:block md:left-[7%] md:top-[350px]" depth={14} enter={650} bob={{ dur: '8s', delay: '-3s', rot: '0.8deg' }}>
        <div className="float-card w-[250px] p-4">
          <p className="t-label">Job posting</p>
          <p className="mt-2 text-[14px] font-semibold text-fg">Frontend Engineer</p>
          <div className="mt-3 space-y-2" aria-hidden="true">
            <div className="h-2 w-full rounded-full bg-sunken" />
            <div className="h-2 w-[86%] rounded-full bg-sunken" />
            <div className="h-2 w-[64%] rounded-full bg-sunken" />
          </div>
        </div>
      </Floater>

      {/* The letter, writing itself */}
      <Floater className="hidden md:block md:right-[1%] md:top-[48px]" depth={20} enter={750} bob={{ dur: '7.5s', delay: '-1.5s', rot: '1deg' }}>
        <div className="float-card w-[270px] p-4">
          <div className="flex items-center justify-between">
            <p className="t-label">Cover letter</p>
            <span className="text-[12px] text-fg-3">Your voice</span>
          </div>
          <p className="mt-2 min-h-[88px] text-[13.5px] leading-[1.55] text-fg-2">
            {typed}
            <span className="caret ml-px inline-block h-[14px] w-[1.5px] translate-y-[2px] bg-fg" />
          </p>
        </div>
      </Floater>

      <Floater className="hidden md:block md:right-[8%] md:top-[360px]" depth={30} enter={900} bob={{ dur: '6s', delay: '-2s', amp: '10px', rot: '-1deg' }}>
        <span className="chip chip-green h-9 px-3.5 text-[13.5px] shadow-[var(--elev-md)]">
          <MapPin size={14} aria-hidden="true" /> Hybrid · matches your preferences
        </span>
      </Floater>

      <Floater className="hidden lg:block lg:left-[26%] lg:top-[540px]" depth={34} enter={1050} bob={{ dur: '6.5s', delay: '-4s', amp: '9px', rot: '1.5deg' }}>
        <span className="chip h-9 bg-surface px-3.5 text-[13.5px] shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-md)]">
          <FileText size={14} aria-hidden="true" /> Portfolio.md added
        </span>
      </Floater>
    </div>
  )
}
