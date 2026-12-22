import { useId, useMemo, useRef } from 'react'
import { buildBranch } from '../../lib/olive'
import { useInView } from '../../lib/motion'

/**
 * A drawn olive branch that grows from base to tip, then sways a little.
 * Decorative: always hidden from assistive technology.
 *
 * curve: four points of a cubic Bézier inside the viewBox.
 * grown: 0..1, how much of the branch is out. Omit it to grow once on first view.
 */
export default function OliveBranch({ viewBox, curve, grown, className = '', ...shape }) {
  const ref = useRef(null)
  const maskId = useId()
  const seen = useInView(ref, { once: true, threshold: 0.05 })
  const onScreen = useInView(ref, { threshold: 0 })
  const key = JSON.stringify([curve, shape])
  // eslint-disable-next-line react/exhaustive-deps
  const branch = useMemo(() => buildBranch({ curve, ...shape }), [key])

  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      className={`olive ${className}`}
      data-grown={grown === undefined ? seen : true}
      data-paused={!onScreen}
      aria-hidden="true"
      focusable="false"
    >
      {/* The stem is uncovered along its length, so it grows out before the leaves do. */}
      <mask id={maskId} maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000">
        <path
          className="olive-reveal"
          d={`M${curve[0]}C${curve.slice(1).join(' ')}`}
          pathLength="1"
          strokeWidth={(shape.thick ?? 11) * 3}
          style={{ strokeDashoffset: seen ? 0 : 1 }}
        />
      </mask>
      <path className="olive-stem" d={branch.stem} mask={`url(#${maskId})`} />
      {branch.twigs.map((twig, i) => (
        <g
          key={i}
          className="olive-twig"
          data-out={grown === undefined || twig.t <= grown}
          style={{
            transformOrigin: `${twig.x}px ${twig.y}px`,
            '--delay': grown === undefined ? `${Math.round(200 + twig.t * 1500)}ms` : '0ms',
            '--sway': `${5 + (i % 5)}s`,
          }}
        >
          <path className="olive-stem" d={twig.stem} />
          {twig.leaves.map((leaf, j) => (
            <g key={j} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle})`}>
              <path className={`olive-leaf leaf-${leaf.tone}`} d={leaf.d} style={{ '--i': j }} />
            </g>
          ))}
          {twig.fruit.map((olive, j) => (
            <g key={j} transform={`translate(${olive.x} ${olive.y})`}>
              <g className="olive-fruit" style={{ '--i': twig.leaves.length + j }}>
                <path className="olive-stalk" d={`M0 0V${olive.drop}`} />
                <ellipse cy={olive.drop + olive.r * 1.15} rx={olive.r} ry={olive.r * 1.3} />
              </g>
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
