import { useCountUp } from './motion'

/**
 * Circular fit score. The arc and the number animate together once `active`.
 * Colour follows the app's scorer: green for a strong fit.
 */
export default function ScoreRing({ score, active, size = 88, stroke = 7 }) {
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
          stroke="var(--brand-green)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="tnum absolute font-display text-[28px] font-semibold tracking-[-0.04em] text-fg">{value}</span>
    </div>
  )
}
