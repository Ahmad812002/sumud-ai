import { Code2, Heart, Scale, Sprout } from 'lucide-react'
import Button from '../../components/ui/Button'
import Reveal from '../../components/ui/Reveal'
import { Container, Section } from '../../components/ui/Layout'

// Roles and bios: placeholders until each person confirms their own wording.
const team = [
  { name: 'Ahmad', role: 'Creator', bio: 'Started Sumud during a job search in Germany.', tone: 'bg-fg text-white' },
  { name: 'Omar', role: 'Design', bio: 'Leads product design and the Sumud interface.', tone: 'bg-brand-red-soft text-brand-red' },
  { name: 'Rawand', role: 'Engineering', bio: 'Works on the backend and the retrieval system.', tone: 'bg-brand-green-soft text-brand-green' },
]

const values = [
  {
    icon: Sprout,
    title: 'Steadfast',
    body: 'A job search is long. We build for the fortieth application, not just the first, and we keep improving Sumud the same way.',
  },
  {
    icon: Heart,
    title: 'Personal',
    body: 'Your story is the product. Every score, letter and answer starts from your own documents, not a template.',
  },
  {
    icon: Scale,
    title: 'Honest',
    body: 'A fit score that only counts what you can prove. Gaps are shown, not hidden, so you can address them.',
  },
  {
    icon: Code2,
    title: 'Open',
    body: 'Every line of Sumud is public under the MIT license. Read it, run it yourself, or help us improve it.',
  },
]

const facts = [
  { value: '0', label: 'AI frameworks. The retrieval system is built from scratch.' },
  { value: '4', label: 'File types you can upload: PDF, Word, text and Markdown.' },
  { value: '8', label: 'Most relevant pieces of your story weighed for every job.' },
  { value: 'MIT', label: 'License. Free to read, use and change.' },
]

export default function About() {
  return (
    <>
      <title>About · Sumud AI</title>
      <meta name="description" content="Why Sumud exists, what the name means, and the people building it." />

      {/* Hero */}
      <Container as="header" className="pb-16 pt-16 md:pb-24 md:pt-24">
        <Reveal>
          <p className="t-label">About</p>
          <h1 className="t-display t-hero mt-5 max-w-[15ch]">The job-search partner we wished we had.</h1>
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
        <Container className="grid gap-14 md:grid-cols-[1fr_1.15fr] md:gap-20">
          <Reveal>
            <p className="t-label">Our story</p>
            <h2 className="t-display t-h2 mt-4">Started in a hard season.</h2>
          </Reveal>
          <Reveal delay={60} className="space-y-5 text-[17px] leading-[1.7] text-fg-2">
            <p>
              Sumud began as a personal tool. Its creator was living alone in Germany, handling rent and daily
              life while applying for jobs in their field, and there were not enough hours in the day to write a
              tailored cover letter for every application.
            </p>
            <p>
              General AI tools helped with the writing, but none of them knew the person behind the application.
              Every chat started from zero. So Sumud was built to do what they could not: you feed it your
              documents once, it remembers your whole career, and it uses that to score jobs and draft letters in
              your own voice.
            </p>
            <p>
              What started as a way through one job search is now an open-source project, built by a small team
              for anyone who is still applying.
            </p>
          </Reveal>
        </Container>
      </section>

      {/* Name */}
      <section className="band-ink py-24 md:py-32">
        <Container className="grid items-center gap-12 md:grid-cols-[auto_1fr] md:gap-20">
          <Reveal>
            <p className="font-arabic text-[clamp(88px,14vw,168px)] font-semibold leading-none text-white" lang="ar">
              صمود
            </p>
          </Reveal>
          <Reveal delay={80}>
            <p className="text-[15px] font-semibold text-white">
              Sumud <span className="font-normal text-white/55">/ su·mood / · Arabic</span>
            </p>
            <p className="t-display mt-4 max-w-[22ch] text-[clamp(1.75rem,1.2rem+1.8vw,2.75rem)] leading-[1.15] text-white">
              Steadfastness. Keep going even when it is hard.
            </p>
            <p className="mt-5 max-w-[34rem] text-[16px] leading-relaxed text-white/65">
              Most of a job search is waiting and rejection, and the hardest part is often just continuing. The
              name is a reminder of what Sumud is for: taking enough weight off that you can keep applying.
            </p>
          </Reveal>
        </Container>
      </section>

      {/* Values */}
      <Section label="What we value" title="Four principles behind every decision.">
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} delay={i * 60}>
              <span className="grid h-11 w-11 place-items-center rounded-[var(--r-md)] bg-sunken text-fg">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="t-display t-h3 mt-5">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{body}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Facts */}
      <section className="bg-sunken py-20 md:py-24">
        <Container>
          <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(({ value, label }, i) => (
              // Label first in the DOM (dt/dd order), value shown first visually.
              <Reveal key={label} delay={i * 60} className="flex flex-col-reverse border-t border-hairline-strong pt-6">
                <dt className="mt-3 max-w-[26ch] text-[15px] leading-relaxed text-fg-2">{label}</dt>
                <dd className="tnum font-display text-[56px] font-semibold leading-none tracking-[-0.045em] text-fg">{value}</dd>
              </Reveal>
            ))}
          </dl>
        </Container>
      </section>

      {/* Team */}
      <Section label="The team" title="A small team of builders." intro="Sumud is built by a team of three, in the open, with feedback from the people who use it.">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {team.map(({ name, role, bio, tone }, i) => (
            <Reveal as="li" key={name} delay={i * 60} className="card p-7">
              <span className={`grid h-14 w-14 place-items-center rounded-[16px] font-display text-[24px] font-semibold ${tone}`} aria-hidden="true">
                {name.charAt(0)}
              </span>
              <h3 className="mt-6 text-[18px] font-semibold text-fg">{name}</h3>
              <p className="text-[14px] text-fg-3">{role}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-fg-2">{bio}</p>
            </Reveal>
          ))}
        </ul>
      </Section>

      {/* Open source + contact */}
      <section className="pb-24 md:pb-32">
        <Container className="grid gap-5 md:grid-cols-2">
          <Reveal className="card-sunken flex flex-col items-start p-8 md:p-10">
            <Code2 size={22} className="text-fg" aria-hidden="true" />
            <h2 className="t-display t-h3 mt-5">Built in the open</h2>
            <p className="mt-2 flex-1 text-[15px] leading-relaxed text-fg-2">
              Read the code, file an issue, or run Sumud yourself with your own API keys.
            </p>
            <Button href="https://github.com/Ahmad812002/sumud-ai" variant="secondary" arrow className="mt-8" target="_blank" rel="noreferrer">
              View on GitHub
            </Button>
          </Reveal>
          <Reveal delay={60} className="band-ink flex flex-col items-start rounded-[var(--r-lg)] p-8 md:p-10">
            <Heart size={22} className="text-white" aria-hidden="true" />
            <h2 className="t-display t-h3 mt-5 text-white">Tell us what would help</h2>
            <p className="mt-2 flex-1 text-[15px] leading-relaxed text-white/65">
              Sumud was built by job seekers, for job seekers. Feedback shapes what we build next.
            </p>
            <Button to="/contact" variant="secondary" arrow className="mt-8">
              Get in touch
            </Button>
          </Reveal>
        </Container>
      </section>
    </>
  )
}
