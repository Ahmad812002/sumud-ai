import { useEffect, useRef, useState } from 'react'

/**
 * Fades and lifts its child into view the first time it enters the viewport.
 * Motion lives in CSS ([data-reveal] in styles/site.css) and is skipped
 * entirely under prefers-reduced-motion, so this only flips an attribute.
 *
 * delay: stagger in ms for items in a row (keep steps at 40-60ms).
 */
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', style, children, ...props }) {
  const ref = useRef(null)
  // Very old browsers without IntersectionObserver just show the content.
  const [visible, setVisible] = useState(() => !('IntersectionObserver' in window))

  useEffect(() => {
    const node = ref.current
    if (!node || visible) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect() // reveal once; scrolling back up should not replay it
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.15 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [visible])

  return (
    <Tag
      ref={ref}
      data-reveal={visible ? 'in' : 'out'}
      className={className}
      style={delay ? { ...style, '--reveal-delay': `${delay}ms` } : style}
      {...props}
    >
      {children}
    </Tag>
  )
}
