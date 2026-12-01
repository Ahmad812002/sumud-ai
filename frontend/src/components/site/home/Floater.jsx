/**
 * A floating object: three nested layers so transforms never fight.
 * outer: pointer parallax (--depth, read from --mx/--my on a .hero-stage ancestor),
 * middle: one-time entrance, inner: idle bob.
 */
export default function Floater({ className = '', depth = 12, enter = 400, bob = {}, children }) {
  return (
    <div className={`float-obj ${className}`} style={{ '--depth': depth }}>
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
