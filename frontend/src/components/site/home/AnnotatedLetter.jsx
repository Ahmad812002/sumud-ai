import { useId, useState } from 'react'
import { Container } from '../../ui/Layout'

// `from` makes a sentence selectable and says what it is built on.
const PARAGRAPHS = [
  [{ text: 'Dear Northwind team,' }],
  [
    {
      text: 'Last year I rebuilt the checkout of a grocery delivery app in React and TypeScript.',
      from: 'Lina’s CV', quote: 'Rebuilt the checkout of a grocery delivery app in React and TypeScript',
      why: 'The post asks for three years with exactly these two, so this comes first.',
    },
    {
      text: 'You’re looking for someone to own your customer web app, and that is the part of the work I like most.',
      from: 'The job post', quote: 'We’re looking for someone to own our customer web app',
      why: 'One sentence about them, so it can’t be mistaken for a letter sent to fifty companies.',
    },
  ],
  [
    {
      text: 'I also cut our product page from 4.1 to 1.6 seconds, and wrote the accessibility checklist that every team there still uses.',
      from: 'Lina’s CV', quote: 'Cut product page load time from 4.1 to 1.6 seconds',
      why: 'A number says more than “passionate about performance”.',
    },
    {
      text: 'Our designers and I moved 40 screens onto one design system, which taught me to ask questions early.',
      from: 'Checkout_rebuild.md', quote: 'A project write-up Lina added next to her CV',
      why: 'The lesson was never on the CV. It came from the longer document.',
    },
  ],
  [
    {
      text: 'My German is at B1 and getting better.',
      from: 'Lina’s CV', quote: 'Arabic (native), English (C1), German (B1)',
      why: 'The post calls German a plus. Better to say where you stand than to leave them guessing.',
    },
  ],
  [{ text: 'Kind regards,\nLina Haddad' }],
]
const SOURCED = PARAGRAPHS.flat().filter(sentence => sentence.from)

function Note({ sentence }) {
  return (
    <>
      <p className="text-[14px] text-on-band/75">From {sentence.from}</p>
      <p className="t-display mt-2 text-[21px] leading-snug tracking-[-0.02em]">{sentence.quote}</p>
      <p className="mt-4 text-[15.5px] leading-relaxed text-on-band/85">{sentence.why}</p>
    </>
  )
}

/** A finished letter where each sentence shows what it was built from. */
export default function AnnotatedLetter() {
  const id = useId()
  const [active, setActive] = useState(0)

  return (
    <section aria-labelledby={`${id}-title`} className="py-24 md:py-32">
      <Container>
        <div className="max-w-[680px]">
          <h2 id={`${id}-title`} className="t-display t-h2">A letter made of things you actually did.</h2>
          <p className="t-lead mt-5">Pick a sentence to see where it came from.</p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-8">
          <div className="card space-y-6 px-6 py-9 text-[17px] leading-[1.75] text-fg md:px-14 md:py-14 md:text-[19px]">
            {PARAGRAPHS.map((sentences, i) => (
              <p key={i} className="whitespace-pre-line">
                {sentences.map(sentence => {
                  if (!sentence.from) return sentence.text
                  const n = SOURCED.indexOf(sentence)
                  return (
                    <span key={n}>
                      <span
                        role="button"
                        tabIndex={0}
                        aria-pressed={active === n}
                        aria-controls={`${id}-note`}
                        className="sentence"
                        onPointerEnter={e => e.pointerType === 'mouse' && setActive(n)}
                        onFocus={() => setActive(n)}
                        onClick={() => setActive(n)}
                        onKeyDown={e => {
                          if (e.key !== 'Enter' && e.key !== ' ') return
                          e.preventDefault()
                          setActive(n)
                        }}
                      >
                        {sentence.text}
                      </span>{' '}
                    </span>
                  )
                })}
              </p>
            ))}
          </div>

          {/* All notes share one grid cell, so the panel is always as tall as the longest one. */}
          <div id={`${id}-note`} aria-live="polite" className="band-ink sticky bottom-4 grid rounded-[var(--r-lg)] p-6 md:p-8 lg:bottom-auto lg:top-28">
            {SOURCED.map((sentence, n) => (
              <div key={n} aria-hidden={active !== n} className={`col-start-1 row-start-1 transition-opacity duration-200 ${active === n ? '' : 'invisible opacity-0'}`}>
                <Note sentence={sentence} />
              </div>
            ))}
          </div>
        </div>
        <p className="mt-6 max-w-[64ch] text-[14.5px] leading-relaxed text-fg-2">
          An example, with notes we added. What you get is a draft you can edit. It can still get a detail wrong, so read it before it goes anywhere.
        </p>
      </Container>
    </section>
  )
}
