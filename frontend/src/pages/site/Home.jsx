import { useRef } from 'react'
import Button from '../../components/ui/Button'
import Reveal from '../../components/ui/Reveal'
import { Container } from '../../components/ui/Layout'
import HeroStage from '../../components/site/home/HeroStage'
import HowItWorks from '../../components/site/home/HowItWorks'
import Features from '../../components/site/home/Features'
import YourData from '../../components/site/home/YourData'
import Story from '../../components/site/home/Story'
import BlogTeaser from '../../components/site/home/BlogTeaser'
import Faq from '../../components/site/home/Faq'
import FinalCta from '../../components/site/home/FinalCta'

export default function Home() {
  const heroRef = useRef(null)

  return (
    <>
      <section ref={heroRef} className="relative overflow-hidden pb-8 pt-16 md:pb-16 md:pt-24">
        <Container className="text-center">
          <Reveal>
            <p className="t-label inline-flex items-center gap-2">
              <span className="font-arabic text-[15px] font-semibold text-fg" lang="ar">صمود</span>
              <span aria-hidden="true">·</span>
              Sumud means steadfastness
            </p>
          </Reveal>
          <Reveal delay={60}>
            <h1 className="t-display t-hero mx-auto mt-6 max-w-[14ch]">
              Your whole story, behind every application.
            </h1>
          </Reveal>
          <Reveal delay={120}>
            <p className="t-lead mx-auto mt-6 max-w-[34rem]">
              Sumud reads your CV, past letters and projects once. Then it scores every job you find and
              drafts a cover letter that sounds like you, not like a template.
            </p>
          </Reveal>
          <Reveal delay={180} className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button to="/app/settings" size="lg" arrow className="w-full sm:w-auto">
              Start with your CV
            </Button>
            <Button to="/#how-it-works" size="lg" variant="secondary" className="w-full sm:w-auto">
              See how it works
            </Button>
          </Reveal>
          <Reveal delay={220}>
            <p className="mt-5 text-[13px] text-fg-3">Open source · MIT licensed</p>
          </Reveal>
        </Container>

        <Container>
          <HeroStage areaRef={heroRef} />
        </Container>
      </section>

      <HowItWorks />
      <Features />
      <YourData />
      <Story />
      <BlogTeaser />
      <Faq />
      <FinalCta />
    </>
  )
}
