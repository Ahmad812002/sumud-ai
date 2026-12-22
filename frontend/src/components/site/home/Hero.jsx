import Button from '../../ui/Button'
import { Container } from '../../ui/Layout'
import OliveBranch from '../../olive/OliveBranch'

/** Headline on the left, an olive branch reaching in from the top right corner. */
export default function Hero() {
  return (
    <section className="relative -mt-[var(--nav-h)] overflow-clip pt-[var(--nav-h)]">
      <OliveBranch
        viewBox="0 0 760 700"
        curve={[[800, -90], [640, 170], [430, 250], [120, 560]]}
        twigs={19}
        size={70}
        reach={190}
        thick={17}
        olives={7}
        seed={31}
        className="pointer-events-none absolute right-[-190px] top-[-84px] w-[480px] sm:right-[-120px] sm:w-[560px] lg:right-[max(-60px,calc(50vw-780px))] lg:top-[-20px] lg:w-[min(55vw,820px)]"
      />
      <Container className="relative flex min-h-[min(calc(100dvh-var(--nav-h)),820px)] flex-col justify-end pb-16 pt-[230px] sm:pt-[280px] lg:justify-center lg:pb-24 lg:pt-12">
        <h1 className="t-display max-w-[11ch] text-[clamp(2.9rem,1.5rem+5.6vw,6.1rem)]">
          You keep going. Sumud does the paperwork.
        </h1>
        <p className="t-lead mt-7 max-w-[31rem]">
          Add your CV once. Sumud tells you how well each job fits, drafts the cover letter from your real
          experience, and reminds you when it’s time to follow up.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button to="/signup" size="lg">Create your account</Button>
          <Button to="/#try" size="lg" variant="secondary">Try it with a job post</Button>
        </div>
      </Container>
    </section>
  )
}
