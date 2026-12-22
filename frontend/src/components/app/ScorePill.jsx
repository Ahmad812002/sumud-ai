import { scoreTone } from '../../lib/score'

const tones = {
  green: 'bg-brand-green-soft text-brand-green',
  ink: 'bg-sunken text-fg-2',
  red: 'bg-brand-red-soft text-brand-red',
}

export default function ScorePill({ score, className = '' }) {
  if (score === undefined || score === null) return null
  return (
    <span className={`tnum inline-grid h-7 min-w-9 shrink-0 place-items-center rounded-lg px-2 text-[14px] font-semibold ${tones[scoreTone(score)]} ${className}`}>
      <span className="sr-only">Fit score </span>{score}
    </span>
  )
}
