import { useMemo } from 'react'
import { buildTree } from '../../lib/olive'

/**
 * The tree on the dashboard: one sprig for every application sent, one olive for
 * every interview. Empty places stay visible as faint outlines, so a new tree
 * looks like somewhere to go rather than something missing.
 */
export default function OliveTree({ sprigs = 0, olives = 0, label, className = '' }) {
  const tree = useMemo(() => buildTree(), [])

  return (
    <svg viewBox="0 0 480 420" className={`olive ${className}`} data-grown="true" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <path d="M96 405Q240 396 384 405" className="olive-ground" />
      {tree.stems.map((d, i) => <path key={i} className="olive-stem" d={d} />)}
      {tree.sprigs.map((sprig, i) => {
        const grown = i < sprigs
        return (
          <g key={i} className={grown ? 'olive-twig' : undefined} data-out={grown} style={{ transformOrigin: `${sprig.x}px ${sprig.y}px`, '--delay': `${Math.min(i, 30) * 60}ms`, '--sway': `${5 + (i % 5)}s` }}>
            <path className="olive-stem" d={sprig.stem} />
            {sprig.leaves.map((leaf, j) => (
              <g key={j} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle})`}>
                <path className={grown ? `olive-leaf leaf-${leaf.tone}` : 'olive-empty'} d={leaf.d} style={{ '--i': j }} />
              </g>
            ))}
            {grown && i < olives && sprig.fruit.map((olive, j) => (
              <g key={j} transform={`translate(${olive.x} ${olive.y})`}>
                <g className="olive-fruit" style={{ '--i': 8 }}>
                  <path className="olive-stalk" d={`M0 0V${olive.drop}`} />
                  <ellipse cy={olive.drop + olive.r * 1.6} rx={olive.r * 1.4} ry={olive.r * 1.8} />
                </g>
              </g>
            ))}
          </g>
        )
      })}
    </svg>
  )
}
