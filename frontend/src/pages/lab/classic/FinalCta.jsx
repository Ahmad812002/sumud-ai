import { useRef } from 'react'
import { Check, FileText, Sparkle } from 'lucide-react'
import Button from '../../../components/ui/Button'
import { Container } from '../../../components/ui/Layout'
import Floater from './Floater'
import { useInView, usePointerParallax } from '../../../lib/motion'

/* Closing band: the hero's floating objects return, small and quiet,
   around the one action the page has been building towards. */
export default function FinalCta() {
  const areaRef = useRef(null)
  const stageRef = useRef(null)
  const inView = useInView(stageRef, { threshold: 0.2 })
  usePointerParallax(areaRef, stageRef)

  return (
    <section ref={areaRef} className="pb-24 md:pb-32">
      <Container>
        <div
          ref={stageRef}
          data-paused={!inView}
          className="hero-stage relative overflow-hidden rounded-[var(--r-xl)] bg-sunken px-6 py-20 text-center md:px-16 md:py-28"
        >
          <div className="hero-backdrop inset-0" />

          <Floater className="hidden lg:block lg:left-[6%] lg:top-[22%]" depth={22} enter={0} bob={{ dur: '7s', rot: '-2deg' }}>
            <span className="chip h-10 bg-surface px-4 text-[14px] text-fg shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-md)]">
              <FileText size={15} className="text-brand-red" aria-hidden="true" /> CV_2026.pdf
            </span>
          </Floater>
          <Floater className="hidden lg:block lg:bottom-[18%] lg:left-[11%]" depth={30} enter={120} bob={{ dur: '6s', delay: '-2s', rot: '1.5deg' }}>
            <span className="chip chip-green h-10 px-4 text-[14px] shadow-[var(--elev-md)]">
              <Sparkle size={14} aria-hidden="true" /> 87 · Strong fit
            </span>
          </Floater>
          <Floater className="hidden lg:block lg:right-[7%] lg:top-[26%]" depth={26} enter={240} bob={{ dur: '8s', delay: '-4s', rot: '2deg' }}>
            <span className="chip h-10 bg-surface px-4 text-[14px] text-fg shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-md)]">
              <Check size={15} className="text-brand-green" aria-hidden="true" /> Letter ready
            </span>
          </Floater>

          <div className="relative z-10">
            <h2 className="t-display mx-auto max-w-[14ch] text-[clamp(2.25rem,1.5rem+3.5vw,4.25rem)]">
              Keep applying. Sumud keeps up.
            </h2>
            <p className="t-lead mx-auto mt-5 max-w-[30rem]">
              Upload it once, then score any job you find.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button to="/signup" size="lg" arrow className="w-full sm:w-auto">
                Start with your CV
              </Button>
              <Button href="https://github.com/Ahmad812002/sumud-ai" size="lg" variant="secondary" className="w-full sm:w-auto" target="_blank" rel="noreferrer">
                View on GitHub
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
