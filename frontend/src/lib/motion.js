import { useEffect, useRef, useState } from 'react'

export const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

const finePointer = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false

/** True while the element is on screen. `once` keeps it true after the first sighting. */
export function useInView(ref, { once = false, rootMargin = '0px', threshold = 0.2 } = {}) {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting)
        if (entry.isIntersecting && once) observer.disconnect()
      },
      { rootMargin, threshold },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, once, rootMargin, threshold])

  return inView
}

/**
 * Counts from 0 to `target` once `active` turns true, on the same strong
 * ease-out curve as the score ring so the number and the arc land together.
 */
export function useCountUp(target, active, { duration = 1400, delay = 500 } = {}) {
  const [value, setValue] = useState(0)
  const reduced = prefersReducedMotion()

  useEffect(() => {
    if (!active || reduced) return
    let frame
    const start = performance.now() + delay
    const tick = now => {
      const t = Math.min(Math.max((now - start) / duration, 0), 1)
      const eased = 1 - Math.pow(1 - t, 5) // close to cubic-bezier(0.23, 1, 0.32, 1)
      setValue(Math.round(eased * target))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, active, reduced, duration, delay])

  if (active && reduced) return target // no counting: show the answer
  return value
}

/** Reveals `text` a few characters at a time once `active`, like someone typing. */
export function useTypewriter(text, active, { cps = 38, delay = 1200 } = {}) {
  const [count, setCount] = useState(0)
  const reduced = prefersReducedMotion()

  useEffect(() => {
    if (!active || reduced) return
    let interval
    const timeout = setTimeout(() => {
      interval = setInterval(() => {
        setCount(c => {
          if (c >= text.length) {
            clearInterval(interval)
            return c
          }
          return c + 1
        })
      }, 1000 / cps)
    }, delay)
    return () => {
      clearTimeout(timeout)
      clearInterval(interval)
    }
  }, [text, active, reduced, cps, delay])

  if (active && reduced) return text
  return text.slice(0, count)
}

/** 'auto' when the user asked for reduced motion, otherwise 'smooth'. For scrollTo / scrollIntoView. */
export const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth')

/**
 * Pointer parallax: while the pointer moves over `areaRef`, each [data-depth]
 * object inside `stageRef` is offset by depth x pointer position (-1..1).
 * Transforms are written on the objects themselves (not a CSS variable on the
 * parent), so a pointer move restyles only the handful of moving elements.
 * Mouse and trackpad only; touch and reduced motion get a still scene.
 */
export function usePointerParallax(areaRef, stageRef) {
  const frame = useRef(0)

  useEffect(() => {
    const area = areaRef.current
    const stage = stageRef.current
    if (!area || !stage || !finePointer() || prefersReducedMotion()) return

    const objects = [...stage.querySelectorAll('[data-depth]')].map(el => ({ el, depth: Number(el.dataset.depth) || 0 }))
    const set = (x, y) => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => {
        for (const { el, depth } of objects) {
          el.style.transform = `translate3d(${(x * depth).toFixed(2)}px, ${(y * depth).toFixed(2)}px, 0)`
        }
      })
    }
    const onMove = e => {
      const rect = stage.getBoundingClientRect()
      const x = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
      const y = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
      set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)))
    }
    const onLeave = () => set(0, 0)

    area.addEventListener('pointermove', onMove)
    area.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame.current)
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
    }
  }, [areaRef, stageRef])
}
