import { useCountUp } from '../../lib/motion'

const tones = {
  green: 'var(--brand-green)',
  ink: 'var(--fg)',
  red: 'var(--brand-red)',
}

/**
 * Circular fit score. The arc and the number animate together once `active`.
 * The number is always shown, so colour is never the only signal.
 */
export default function ScoreRing({ score, active, size = 88, stroke = 7, tone = 'green' }) {
  const value = useCountUp(score, active)
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = active ? circumference * (1 - score / 100) : circumference

  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
        <circle
          className="score-ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tones[tone] ?? tones.green}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className="tnum absolute font-display font-semibold tracking-[-0.04em] text-fg"
        style={{ fontSize: Math.round(size * 0.32) }}
      >
        {value}
      </span>
    </div>
  )
}
