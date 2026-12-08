import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { BookOpenText, Code2, Database, FileText, KeyRound, PenLine } from 'lucide-react'
import Reveal from '../../ui/Reveal'
import { Container } from '../../ui/Layout'
import { useInView } from '../../../lib/motion'

/* The one dark band on the page: a deliberate change of pace for the
   "how it actually works" moment. */

const flow = [
  { icon: FileText, title: 'Your documents', note: 'CV, letters, projects' },
  { icon: Database, title: 'Private index', note: 'Split into small pieces' },
  { icon: BookOpenText, title: 'Best matches', note: 'Only what this job needs' },
  { icon: PenLine, title: 'Your answer', note: 'Grounded, with sources' },
]

const principles = [
  {
    icon: BookOpenText,
    title: 'Retrieval, not guessing',
    body: 'Every score, letter and answer is built from the most relevant pieces of your own files.',
  },
  {
    icon: Code2,
    title: 'Open source',
    body: 'Every line is public under the MIT license. You can read exactly what happens to your data.',
  },
  {
    icon: KeyRound,
    title: 'Run it yourself',
    body: 'Self-host Sumud with your own API keys if you would rather keep everything in your hands.',
  },
]

export default function YourData() {
  const flowRef = useRef(null)
  const active = useInView(flowRef, { once: true, threshold: 0.4 })

  return (
    <section className="band-ink py-24 md:py-32">
      <Container>
        <div className="max-w-[640px]">
          <p className="t-label text-white/55">Under the hood</p>
          <h2 className="t-display t-h2 mt-4 text-white">Built on your story, not the internet.</h2>
          <p className="t-lead mt-5 text-white/70">
            Sumud is a retrieval system built from scratch. Before it writes a word, it finds the parts of your
            experience that matter for this job.
          </p>
        </div>

        {/* Flow: the path of one request */}
        <ol ref={flowRef} data-inview={active} className="mt-16 grid gap-3 md:grid-cols-4 md:gap-0">
          {flow.map(({ icon: Icon, title, note }, i) => (
            <li key={title} className="relative flex items-center gap-4 md:flex-col md:items-start md:gap-0 md:pr-6">
              <span
                className="stagger-item relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-white/[0.06] text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]"
                style={{ '--d': `${i * 220}ms` }}
              >
                <Icon size={20} aria-hidden="true" />
              </span>
              {i < flow.length - 1 && (
                <span
                  className="flow-line absolute left-14 right-0 top-6 hidden h-px md:block"
                  style={{ '--d': `${i * 220 + 120}ms` }}
                  aria-hidden="true"
                />
              )}
              <div className="stagger-item md:mt-5" style={{ '--d': `${i * 220 + 60}ms` }}>
                <p className="text-[15px] font-semibold text-white">{title}</p>
                <p className="mt-0.5 text-[14px] text-white/55">{note}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-20 grid gap-10 border-t border-white/10 pt-12 md:grid-cols-3 md:gap-8">
          {principles.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} delay={i * 60}>
              <Icon size={20} className="text-white/60" aria-hidden="true" />
              <h3 className="t-display t-h3 mt-4 text-white">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/65">{body}</p>
            </Reveal>
          ))}
        </div>

        <p className="mt-14 max-w-[720px] text-[13.5px] leading-relaxed text-white/50">
          To work, Sumud sends pieces of your documents to Nomic for search and to Google Gemini for writing.{' '}
          <Link to="/privacy" className="text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white">
            Read how your data is handled
          </Link>
          .
        </p>
      </Container>
    </section>
  )
}
