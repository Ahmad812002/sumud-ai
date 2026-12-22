import Button from '../../components/ui/Button'
import { Container } from '../../components/ui/Layout'
import TryIt from '../../components/site/home/TryIt'
import AnnotatedLetter from '../../components/site/home/AnnotatedLetter'
import Tuesday from '../../components/site/home/Tuesday'
import Story from '../../components/site/home/Story'
import Faq from '../../components/site/home/Faq'
import FinalCta from '../../components/site/home/FinalCta'

/** Landing idea: the page opens as a letter, addressed to the person reading it. */
export default function LetterHome() {
  return (
    <>
      <section className="band-ink pb-0 pt-14 md:pt-20">
        <Container className="max-w-[920px]">
          <div className="rounded-t-[var(--r-lg)] bg-surface px-6 pb-16 pt-12 text-fg md:px-20 md:pb-24 md:pt-20">
            <p className="text-[18px] text-fg-2 md:text-[20px]">Dear you,</p>
            <h1 className="t-display mt-6 text-[clamp(2.4rem,1.5rem+3.6vw,4.4rem)]">You’ve written this letter forty times. Let’s make it the last one from scratch.</h1>
            <p className="mt-8 max-w-[56ch] text-[18px] leading-[1.75] text-fg-2 md:text-[20px]">
              Sumud keeps your CV, your old letters and your projects in one place. When you find a job, it picks the
              parts that matter, tells you how well you fit, and writes the first draft. You do the part only you can do.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Button to="/signup" size="lg">Create your account</Button>
              <Button to="/#try" size="lg" variant="secondary">Try it with a job post</Button>
            </div>
          </div>
        </Container>
      </section>
      <AnnotatedLetter />
      <TryIt />
      <Tuesday />
      <Story />
      <Faq />
      <FinalCta />
    </>
  )
}
