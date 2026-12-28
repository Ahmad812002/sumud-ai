import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * Native <dialog>: focus is trapped, Escape closes, the page behind is inert.
 * Mount it to open it. variant: 'center' | 'side' | 'top'
 */
export default function Dialog({ title, onClose, variant = 'center', width, hideHeader = false, children }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`dialog ${variant === 'center' ? '' : `dialog-${variant}`}`}
      style={width ? { '--dialog-w': width } : undefined}
      onCancel={e => { e.preventDefault(); onClose() }}
      onPointerDown={e => e.target === ref.current && onClose()} // the dialog itself is only hit on its backdrop
    >
      <div className="min-h-full">
        <div className={hideHeader ? 'sr-only' : 'flex items-center justify-between gap-4 px-6 pt-5'}>
          <h2 id={titleId} className="t-display t-h3">{title}</h2>
          {!hideHeader && (
            <button type="button" className="icon-btn -mr-2" onClick={onClose} aria-label="Close">
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  )
}
