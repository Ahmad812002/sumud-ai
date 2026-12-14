import Button from '../../ui/Button'
import Reveal from '../../ui/Reveal'
import { Container } from '../../ui/Layout'

/* Why Sumud exists, in the creator's own words (from the project README). */
export default function Story() {
  return (
    <section className="py-24 md:py-32">
      <Container className="grid items-start gap-14 md:grid-cols-[1.35fr_1fr] md:gap-20">
        <Reveal as="figure">
          <p className="t-label">Why Sumud exists</p>
          <blockquote className="t-display mt-6 text-[clamp(1.625rem,1.2rem+1.5vw,2.5rem)] leading-[1.18] tracking-[-0.025em] text-fg">
            “I was living alone in Germany, handling rent and daily life while trying to apply for jobs in my field
            at the same time. I didn’t have enough hours in the day to write a tailored cover letter for every
            application. So I built something to do it for me.”
          </blockquote>
          <figcaption className="mt-8 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-fg font-display text-[15px] font-semibold text-white">A</span>
            <span>
              <span className="block text-[15px] font-semibold text-fg">Ahmad</span>
              <span className="block text-[14px] text-fg-3">Creator of Sumud</span>
            </span>
          </figcaption>
        </Reveal>

        <Reveal delay={80} className="card-sunken p-8 md:mt-10 md:p-10">
          <p className="font-arabic text-[56px] font-semibold leading-none text-fg" lang="ar">صمود</p>
          <p className="mt-5 text-[15px] font-semibold text-fg">
            Sumud <span className="font-normal text-fg-3">/ su·mood /</span>
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-fg-2">
            Arabic for steadfastness. Keep going even when it is hard. Keep applying even when it is slow.
          </p>
          <Button to="/about" variant="secondary" arrow className="mt-8">
            Read our story
          </Button>
        </Reveal>
      </Container>
    </section>
  )
}
