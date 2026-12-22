import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Container } from '../../ui/Layout'
import { GITHUB_URL } from '../../../config/site'

/* Lina is the invented person used across the site. `for` lists the jobs each piece would be picked for. */
const pieces = [
  { text: 'Rebuilt a grocery app’s checkout in React.', for: ['frontend'] },
  { text: 'Worked two summers in a bakery.', for: ['support'] },
  { text: 'Cut a product page from 4.1 to 1.6 seconds.', for: ['frontend'] },
  { text: 'Mentored two junior developers.', for: ['lead'] },
  { text: 'Answered customer calls for a year.', for: ['support'] },
  { text: 'Moved 40 screens onto one design system.', for: ['frontend', 'lead'] },
  { text: 'Speaks Arabic, English and some German.', for: ['support'] },
  { text: 'Wrote the accessibility checklist every team uses.', for: ['frontend', 'lead'] },
  { text: 'Teaches an evening HTML course at the library.', for: ['lead', 'support'] },
  { text: 'Tests with Vitest and Playwright.', for: ['frontend'] },
]

const jobs = [
  { id: 'frontend', label: 'Frontend engineer' },
  { id: 'lead', label: 'Team lead' },
  { id: 'support', label: 'Customer support' },
]

/** The one dark band on the page: pick a job and see which parts of one career it calls up. */
export default function YourData() {
  const [job, setJob] = useState('frontend')
  const count = pieces.filter(piece => piece.for.includes(job)).length

  return (
    <section className="band-ink py-24 md:py-32">
      <Container>
        <div className="max-w-[640px]">
          <h2 className="t-display t-h2 text-on-band">Every job sees a different side of you</h2>
          <p className="t-lead mt-5 text-on-band/75">
            Sumud keeps your documents as small pieces. For each post it looks up the closest ones, and those are all the
            AI gets to write from.
          </p>
        </div>

        <div role="group" aria-label="Pick a job" className="mt-12 flex flex-wrap gap-2">
          {jobs.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={job === id} onClick={() => setJob(id)} className="band-pill">
              {label}
            </button>
          ))}
        </div>

        <p className="t-display mt-8 max-w-[1040px] text-[clamp(1.375rem,1rem+1.7vw,2.375rem)] leading-[1.34] tracking-[-0.02em]">
          {pieces.map(({ text, for: picks }) => {
            const Tag = picks.includes(job) ? 'mark' : 'span'
            return (
              <span key={text}>
                <Tag className="piece" data-picked={picks.includes(job)}>{text}</Tag>{' '}
              </span>
            )
          })}
        </p>
        <p aria-live="polite" className="sr-only">{count} of {pieces.length} pieces picked</p>

        <p className="mt-14 max-w-[720px] border-t border-on-band/15 pt-8 text-[15px] leading-relaxed text-on-band/75">
          Your pieces stay in your account, and nobody else’s search can reach them. Google Gemini makes them searchable and does the
          writing. You can{' '}
          <Link to="/privacy" className="band-link">read how your data is handled</Link>, or{' '}
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="band-link">check the code</a>.
        </p>
      </Container>
    </section>
  )
}
