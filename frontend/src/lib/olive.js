/**
 * Geometry for the olive branch and tree. Pure functions: same seed, same plant.
 * Drawing lives in components/olive; colours come from the theme (--leaf-*, --stem, --olive).
 */

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const RAD = Math.PI / 180
const n = value => Math.round(value * 10) / 10
const step = (p, angle, length) => [p[0] + Math.cos(angle * RAD) * length, p[1] + Math.sin(angle * RAD) * length]

/** Point and direction (degrees) at t on a cubic Bézier. */
function cubic([a, b, c, d], t) {
  const u = 1 - t
  const at = i => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]
  const slope = i => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i])
  return { p: [at(0), at(1)], angle: Math.atan2(slope(1), slope(0)) / RAD }
}

/** A stem as a filled outline, thick at the base and thin at the tip. */
function taper(curve, from, to, samples = 24) {
  const left = []
  const right = []
  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    const { p, angle } = cubic(curve, t)
    const half = (from + (to - from) * t) / 2
    left.push(step(p, angle - 90, half))
    right.unshift(step(p, angle + 90, half))
  }
  return `M${[...left, ...right].map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`
}

/** Olive leaves are narrow and pointed at both ends. Drawn from the base at 0,0 along +x. */
export function leafPath(length, width) {
  const w = width / 2
  return `M0 0C${n(length * 0.22)} ${n(-w * 1.15)} ${n(length * 0.68)} ${n(-w * 1.1)} ${n(length)} 0C${n(length * 0.7)} ${n(w * 0.95)} ${n(length * 0.24)} ${n(w * 1.05)} 0 0Z`
}

function leaf(rng, p, angle, size) {
  const length = size * (0.8 + rng() * 0.4)
  // Mostly the green upper side, sometimes the silver underside.
  const roll = rng()
  return {
    x: n(p[0]), y: n(p[1]), angle: n(angle + (rng() - 0.5) * 16),
    d: leafPath(length, length * (0.2 + rng() * 0.06)), length: n(length),
    tone: roll < 0.46 ? 1 : roll < 0.8 ? 2 : 3,
  }
}

/** A twig with leaves in opposite pairs and one at the tip, the way olive grows. */
function twig(rng, base, angle, length, size, pairs, olives = 0) {
  const bend = (rng() - 0.5) * 30
  const end = step(base, angle + bend, length)
  const mid = step(base, angle - bend * 0.4, length * 0.5)
  const curve = [base, step(base, angle - bend * 0.3, length * 0.3), mid, end]
  const leaves = []
  for (let i = 1; i <= pairs; i++) {
    const { p, angle: dir } = cubic(curve, i / (pairs + 0.6))
    const spread = 34 + rng() * 16
    leaves.push(leaf(rng, p, dir - spread, size * (1 - i * 0.035)), leaf(rng, p, dir + spread, size * (1 - i * 0.035)))
  }
  leaves.push(leaf(rng, end, cubic(curve, 1).angle, size * 0.9))
  const fruit = Array.from({ length: olives }, (_, i) => {
    const { p } = cubic(curve, 0.25 + i * 0.35 + rng() * 0.2)
    const r = size * (0.15 + rng() * 0.03)
    return { x: n(p[0] + (rng() - 0.5) * size * 0.35), y: n(p[1]), drop: n(size * (0.18 + rng() * 0.16)), r: n(r) }
  })
  return { x: n(base[0]), y: n(base[1]), stem: taper(curve, 2.2, 0.9, 10), leaves, fruit }
}

/**
 * One long branch along `curve`.
 * @returns { stem, twigs: [{ x, y, t, stem, leaves, fruit }] }  t is 0 at the base, 1 at the tip
 */
export function buildBranch({ curve, twigs = 16, size = 46, reach = 120, thick = 11, seed = 7, olives = 5 }) {
  const rng = random(seed)
  const fruiting = new Set()
  while (fruiting.size < Math.min(olives, twigs)) fruiting.add(Math.floor(rng() * twigs))

  return {
    stem: taper(curve, thick, 2),
    twigs: Array.from({ length: twigs }, (_, i) => {
      const t = 0.06 + (i / (twigs - 1)) * 0.94
      const { p, angle } = cubic(curve, t)
      const last = i === twigs - 1
      const side = i % 2 ? 1 : -1
      const turn = last ? 0 : side * (36 + rng() * 22)
      const length = reach * (1 - t * 0.45) * (0.75 + rng() * 0.45)
      const pairs = Math.max(2, Math.round(length / (size * 0.42)))
      return { t, ...twig(rng, p, angle + turn, length, size * (1 - t * 0.2), pairs, fruiting.has(i) ? 1 + Math.floor(rng() * 2) : 0) }
    }),
  }
}

/**
 * A whole tree. Every sprig is a place for one application, with one olive on it
 * for the interview. Sprigs are shuffled, so the crown fills evenly at any count.
 * viewBox is 0 0 480 420.
 * @returns { stems, sprigs: [{ x, y, stem, leaves, fruit }] }
 */
export function buildTree(seed = 11) {
  const rng = random(seed)
  const stems = []
  const sprigs = []

  const grow = (base, angle, length, thick, depth) => {
    const bend = (rng() - 0.5) * 36
    const end = step(base, angle + bend * 0.5, length)
    const curve = [base, step(base, angle - bend, length * 0.35), step(base, angle + bend * 0.2, length * 0.7), end]
    stems.push(taper(curve, thick, thick * 0.6, 12))
    const sprig = (at, dir) => sprigs.push(twig(rng, at, dir, 34 + rng() * 14, 27, 3, 1))
    if (depth <= 1) {
      const side = rng() < 0.5 ? -1 : 1
      sprig(cubic(curve, 0.62).p, angle + side * (42 + rng() * 20))
    }
    if (depth === 0) return sprig(end, angle + bend * 0.5)
    const forks = depth === 3 ? 4 : 2 + (rng() < 0.35 ? 1 : 0)
    for (let i = 0; i < forks; i++) {
      const fan = (i / (forks - 1) - 0.5) * (depth === 3 ? 124 : 62)
      grow(end, angle + fan + (rng() - 0.5) * 12, length * (depth === 3 ? 0.78 : 0.74) * (0.85 + rng() * 0.3), thick * 0.56, depth - 1)
    }
  }
  grow([240, 404], -90 + (rng() - 0.5) * 8, 104, 26, 3)

  for (let i = sprigs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[sprigs[i], sprigs[j]] = [sprigs[j], sprigs[i]]
  }
  return { stems, sprigs }
}
