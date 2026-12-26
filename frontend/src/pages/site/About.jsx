import Button from '../../components/ui/Button'
import Reveal from '../../components/ui/Reveal'
import { Container } from '../../components/ui/Layout'

const team = [
  {
    name: 'Ahmad',
    role: 'Founder & Lead Full-Stack / AI Engineer',
    bio: 'Started Sumud during a job search in Germany. Built the retrieval system from scratch, the job scorer, and the English and German cover letter writing.',
  },
  {
    name: 'Omar',
    role: 'Lead Product Designer & Frontend Developer',
    bio: 'Designed and built the Sumud interface: the website, the themes, the app pages and the streaming chat. Leads how features should behave.',
  },
  {
    name: 'Rawand',
    role: 'Backend Developer',
    bio: 'Built sign-up, sign-in and account security, and the features around them.',
  },
]

const values = [
  {
    title: 'Steadfast',
    body: 'A job search is long. We build for the fortieth application, not just the first, and we keep improving Sumud the same way.',
  },
  {
    title: 'Personal',
    body: 'Your story is the product. Every score, letter and answer starts from your own documents, not a template.',
  },
  {
    title: 'Honest',
    body: 'A fit score that only counts what you can prove. Gaps are shown, not hidden, so you can address them.',
  },
  {
    title: 'Clear',
    body: 'You can see why you got a score, which documents it used, and what happens to them. Delete a document and its text goes with it.',
  },
]

export default function About() {
  return (
    <>
      <title>About · Sumud AI</title>
      <meta name="description" content="Why Sumud exists, what the name means, and the people building it." />

      {/* Hero */}
      <Container as="header" className="pb-16 pt-16 md:pb-24 md:pt-24">
        <Reveal>
          <h1 className="t-display t-hero max-w-[15ch]">The job-search partner we wished we had.</h1>
        </Reveal>
        <Reveal delay={80}>
          <p className="t-lead mt-6 max-w-[38rem]">
            Sumud helps job seekers apply with less effort and more confidence, by learning their whole story
            once and using it for every application.
          </p>
        </Reveal>
      </Container>

      {/* Story */}
      <section className="border-t border-hairline py-20 md:py-28">
        <Container className="grid grid-cols-1 gap-14 md:grid-cols-[1fr_1.15fr] md:gap-20">
          <Reveal>
            <h2 className="t-display t-h2">Started in a hard season.</h2>
          </Reveal>
          <Reveal delay={60} className="space-y-5 text-[17px] leading-[1.7] text-fg-2">
            <p>
              Sumud began as a personal tool. Its creator was living alone in Germany, handling rent and daily
              life while applying for jobs in their field, and there were not enough hours in the day to write a
              tailored cover letter for every application.
            </p>
            <p>
              General AI tools helped with the writing, but none of them knew the person behind the application.
              Every chat started from zero. So Sumud was built to do what they could not: you add your
              documents once, and it uses them to score jobs and draft letters that start from what you have done.
            </p>
            <p>
              What started as a way through one job search is now a product, built by a small team
              for anyone who is still applying.
            </p>
          </Reveal>
        </Container>
      </section>

      {/* Name */}
      <section className="band-ink py-24 md:py-32">
        <Container className="grid grid-cols-1 items-center gap-12 md:grid-cols-[auto_1fr] md:gap-20">
          <Reveal>
            <p className="font-arabic text-[clamp(88px,14vw,168px)] font-semibold leading-none text-on-band" lang="ar">
              صمود
            </p>
          </Reveal>
          <Reveal delay={80}>
            <p className="text-[15px] font-semibold text-on-band">
              Sumud <span className="font-normal text-on-band/75">/ su·mood / · Arabic</span>
            </p>
            <p className="t-display mt-4 max-w-[22ch] text-[clamp(1.75rem,1.2rem+1.8vw,2.75rem)] leading-[1.15] text-on-band">
              Steadfastness. Keep going even when it is hard.
            </p>
            <p className="mt-5 max-w-[34rem] text-[16px] leading-relaxed text-on-band/75">
              Most of a job search is waiting and rejection, and the hardest part is often just continuing. The
              name is a reminder of what Sumud is for: taking enough weight off that you can keep applying.
            </p>
          </Reveal>
        </Container>
      </section>

      {/* Values */}
      <section className="py-24 md:py-32">
        <Container className="grid grid-cols-1 gap-12 md:grid-cols-[1fr_1.4fr] md:gap-20">
          <Reveal>
            <h2 className="t-display t-h2 max-w-[12ch]">What we hold on to</h2>
          </Reveal>
          <dl>
            {values.map(({ title, body }, i) => (
              <Reveal key={title} delay={i * 50} className="grid grid-cols-1 gap-x-8 gap-y-2 border-t border-hairline py-7 sm:grid-cols-[140px_minmax(0,1fr)]">
                <dt className="t-display text-[22px]">{title}</dt>
                <dd className="text-[16.5px] leading-relaxed text-fg-2">{body}</dd>
              </Reveal>
            ))}
          </dl>
        </Container>
      </section>

      {/* Team */}
      <section className="pb-24 md:pb-32">
        <Container>
          <Reveal>
            <h2 className="t-display t-h2">Three people behind Sumud</h2>
          </Reveal>
          <ul className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-3">
            {team.map(({ name, role, bio }, i) => (
              <Reveal as="li" key={name} delay={i * 60} className="border-t-2 border-fg pt-5">
                <h3 className="t-display text-[26px]">{name}</h3>
                <p className="text-[14.5px] text-fg-3">{role}</p>
                <p className="mt-3 max-w-[34ch] text-[16px] leading-relaxed text-fg-2">{bio}</p>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-16 flex flex-col items-start gap-6 border-t border-hairline pt-10 md:flex-row md:items-center md:justify-between">
            <p className="max-w-[34rem] text-[17px] leading-relaxed text-fg-2">
              Found a problem, or missing something? Tell us. Feedback from people who are applying right now decides what we build next.
            </p>
            <Button to="/contact">Write to us</Button>
          </Reveal>
        </Container>
      </section>
    </>
  )
}
