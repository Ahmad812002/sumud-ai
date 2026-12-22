/**
 * A floating object: three nested layers so transforms never fight.
 * outer: pointer parallax (usePointerParallax sets its transform from data-depth),
 * middle: one-time entrance, inner: idle bob.
 */
export default function Floater({ className = '', depth = 12, enter = 400, bob = {}, children }) {
  return (
    <div className={`float-obj ${className}`} data-depth={depth}>
      <div className="float-enter" style={{ '--enter-delay': `${enter}ms` }}>
        <div
          className="float-bob"
          style={{ '--bob-dur': bob.dur, '--bob-delay': bob.delay, '--bob-amp': bob.amp, '--bob-rot': bob.rot }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
