import { useEffect, useId, useRef, useState } from 'react'
import { Check, Palette } from 'lucide-react'
import { useTheme } from '../../theme/ThemeProvider'
import { AUTO, THEMES } from '../../theme/themes'

/** Compact theme switcher for headers. `up` is for the sidebar: above the button, shifted to stay on screen. */
export default function ThemeMenu({ up = false }) {
  const { choice, setChoice } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    rootRef.current.querySelector('[aria-checked="true"]')?.focus()
    const onPointer = e => !rootRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  const onKeyDown = e => {
    if (!open) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const items = [...rootRef.current.querySelectorAll('[role="menuitemradio"]')]
      const move = e.key === 'ArrowDown' ? 1 : -1
      items[(items.indexOf(document.activeElement) + move + items.length) % items.length].focus()
    }
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        aria-label="Change theme"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(o => !o)}
      >
        <Palette size={18} aria-hidden="true" />
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label="Theme" className={`menu w-[212px] ${up ? 'bottom-full right-[-46px] mb-2' : 'right-0 top-full mt-2'}`}>
          {[...THEMES, { id: AUTO, name: 'Match my device', swatch: ['#eef1e8', '', '', '#0e0e10'] }].map(item => (
            <button key={item.id} type="button" role="menuitemradio" aria-checked={choice === item.id} tabIndex={-1} className="menu-item" onClick={() => setChoice(item.id)}>
              <span className="flex h-5 w-5 shrink-0 overflow-hidden rounded-full shadow-[0_0_0_1px_var(--hairline-strong)]" aria-hidden="true">
                <span className="flex-1" style={{ background: item.swatch[0] }} />
                <span className="flex-1" style={{ background: item.swatch[3] }} />
              </span>
              <span className="flex-1 text-left">{item.name}</span>
              {choice === item.id && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
