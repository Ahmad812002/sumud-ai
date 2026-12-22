import { Check, Minus } from 'lucide-react'
import ScoreRing from '../ui/ScoreRing'
import { scoreTone } from '../../lib/score'

function Points({ title, items, good = false }) {
  if (!items?.length) return null
  return (
    <div>
      <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
      <ul className="mt-3 space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3 text-[15px] leading-relaxed text-fg-2">
            <span className={`mt-[3px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full ${good ? 'bg-brand-green-soft text-brand-green' : 'bg-sunken text-fg-3'}`}>
              {good ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : <Minus size={12} strokeWidth={3} aria-hidden="true" />}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The full answer for one job. `children` is the row of next steps. */
export default function ScoreResult({ title, result, children }) {
  const sources = [...new Set(result.profile_chunks?.map(c => c.metadata?.source).filter(Boolean))]
  return (
    <section aria-label="Fit result" className="result-in card p-6 md:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
        <ScoreRing score={result.fit_score} active size={112} stroke={9} tone={scoreTone(result.fit_score)} />
        <div className="min-w-0">
          {title && <p className="text-[15px] text-fg-2">{title}</p>}
          <h2 className="t-display mt-1 text-[26px] leading-tight">{result.fit_category}</h2>
        </div>
      </div>
      <p className="mt-6 max-w-[64ch] text-[16px] leading-relaxed text-fg-2">{result.reasoning}</p>

      <div className="mt-8 grid grid-cols-1 gap-8 border-t border-hairline pt-8 md:grid-cols-2">
        <Points title="Why you match" items={result.matching_points} good />
        <Points title="Gaps to address" items={result.gaps} />
      </div>

      {result.soft_skills?.length > 0 && (
        <p className="mt-8 text-[15px] leading-relaxed text-fg-2">
          <span className="font-semibold text-fg">Soft skills worth mentioning: </span>
          {result.soft_skills.join(', ')}
        </p>
      )}
      {sources.length > 0 && (
        <p className="mt-3 break-words text-[13.5px] text-fg-3">Based on {sources.join(', ')}</p>
      )}
      {children && <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-hairline pt-6">{children}</div>}
    </section>
  )
}
