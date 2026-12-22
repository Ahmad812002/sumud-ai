import { useDeferredValue, useId, useMemo, useState } from 'react'
import Button from '../../ui/Button'
import { Container } from '../../ui/Layout'
import { CV, JOB_POSTS, PERSON } from '../../../demo/sample'
import { matchJob } from '../../../demo/matcher'
import { scoreTone } from '../../../lib/score'

const toneText = { green: 'text-brand-green', ink: 'text-fg', red: 'text-brand-red' }

/**
 * A working miniature of the scorer. Everything happens in the browser with the
 * keyword matcher from the demo, and the note below the section says so.
 */
export default function TryIt() {
  const id = useId()
  const [text, setText] = useState(JOB_POSTS[0].text)
  const result = useMemo(() => matchJob(text), [text])
  const spoken = useDeferredValue(result) // the live region follows once typing settles

  const proof = new Set(result?.matches.map(m => m.id))
  const current = JOB_POSTS.findIndex(post => post.text === text)

  return (
    <section id="try" aria-labelledby={`${id}-title`} className="bg-sunken py-20 md:py-28">
      <Container>
        <div className="grid grid-cols-1 gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-end">
          <h2 id={`${id}-title`} className="t-display t-h2">Paste a job. See what your CV already proves.</h2>
          <p className="t-lead max-w-[34rem]">
            This is Lina’s CV. She isn’t real, but the matching below is. Pick a post or paste one you’ve been looking at.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="card flex flex-col p-5 md:p-6">
            <label htmlFor={`${id}-post`} className="text-[15px] font-semibold text-fg">Job post</label>
            <div role="group" aria-label="Sample posts" className="mt-3 flex flex-wrap gap-2">
              {JOB_POSTS.map((post, i) => (
                <button key={post.label} type="button" className="pill" aria-pressed={i === current} onClick={() => setText(post.text)}>
                  {post.label}
                </button>
              ))}
            </div>
            <textarea
              id={`${id}-post`}
              value={text}
              onChange={e => setText(e.target.value)}
              onFocus={e => current >= 0 && e.target.select()}
              spellCheck={false}
              className="field mt-4 min-h-[300px] flex-1 resize-none p-4 text-[15px] leading-relaxed"
            />
          </div>

          <div className="card flex flex-col p-5 md:p-8">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="t-display text-[24px]">{PERSON.name}</p>
                <p className="mt-1.5 text-[15px] text-fg-2">{PERSON.role}, {PERSON.place}</p>
              </div>
              <div className="text-right">
                <p className={`tnum font-display text-[56px] font-semibold leading-[0.85] tracking-[-0.04em] ${result ? toneText[scoreTone(result.score)] : 'text-fg-3'}`}>
                  {result ? result.score : '–'}
                </p>
                <p className="mt-2 text-[14px] text-fg-2">{result ? result.category : 'No score yet'}</p>
              </div>
            </div>
            <p role="status" className="sr-only">
              {spoken ? `Fit score ${spoken.score}. ${spoken.category}. ${spoken.matches.length} matches, ${spoken.gaps.length} gaps.` : 'Not enough to score yet.'}
            </p>

            <div className="mt-7 flex-1 space-y-5 border-t border-hairline pt-6">
              {CV.map(section => (
                <div key={section.heading} className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-[96px_minmax(0,1fr)]">
                  <h3 className="pt-0.5 text-[13.5px] text-fg-3">{section.heading}</h3>
                  <ul className="space-y-1.5">
                    {section.lines.map(line => (
                      <li key={line.text} className="text-[15.5px] leading-relaxed">
                        <span className="cv-line" data-proof={line.proves.some(skill => proof.has(skill))}>{line.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="mt-7 min-h-[76px] border-t border-hairline pt-5 text-[15px] leading-relaxed">
              {!result ? (
                <p className="text-fg-2">Keep going. The demo needs at least three skills it knows before it can judge, and it mostly knows tech jobs.</p>
              ) : result.gaps.length ? (
                <p className="text-fg-2">
                  <span className="font-semibold text-fg">Not in the CV: </span>
                  {result.gaps.map(gap => gap.label + (gap.note ? ` (${gap.note})` : '')).join(', ')}
                </p>
              ) : (
                <p className="text-fg-2">Everything this post names is somewhere in the CV. Time to write.</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
          <p className="max-w-[60ch] text-[14.5px] leading-relaxed text-fg-2">
            This preview looks for words, in your browser, and sends nothing. With an account, an AI model reads the
            post and your own documents for meaning.
          </p>
          <Button to="/signup" className="shrink-0">Score with your own CV</Button>
        </div>
      </Container>
    </section>
  )
}
