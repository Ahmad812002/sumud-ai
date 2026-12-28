import { useCallback, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { ToastContext } from './toast-context'

const ICONS = { success: CheckCircle2, error: XCircle, info: Info }
const ICON_TONE = { success: 'text-brand-green', error: 'text-brand-red', info: 'text-fg-2' }
const DURATION = { success: 4000, info: 5000, error: 7000 }
const LEAVE_MS = 160

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const nextId = useRef(0)

  const dismiss = useCallback(id => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setToasts(list => list.map(t => (t.id === id ? { ...t, leaving: true } : t)))
    setTimeout(() => setToasts(list => list.filter(t => t.id !== id)), LEAVE_MS)
  }, [])

  const toast = useCallback(
    ({ tone = 'info', title, description, action }) => {
      const id = ++nextId.current
      setToasts(list => [...list.slice(-2), { id, tone, title, description, action }]) // max 3 on screen
      const ms = action ? Math.max(DURATION[tone], 6000) : DURATION[tone]
      timers.current.set(id, setTimeout(() => dismiss(id), ms))
      return id
    },
    [dismiss],
  )

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Polite live region: announced without stealing focus. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--app-bottom)+12px)] z-50 flex flex-col items-center gap-2 px-4 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:items-end"
      >
        {toasts.map(t => {
          const Icon = ICONS[t.tone] ?? Info
          return (
            <div
              key={t.id}
              data-leaving={t.leaving || undefined}
              className="toast flex w-full max-w-[400px] items-start gap-3 rounded-[14px] bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline),var(--elev-lg)]"
            >
              <Icon size={18} className={`mt-0.5 shrink-0 ${ICON_TONE[t.tone]}`} aria-hidden="true" />
              <div className="min-w-0 flex-1 break-words">
                <p className="text-[14.5px] font-semibold leading-snug text-fg">{t.title}</p>
                {t.description && <p className="mt-0.5 text-[13.5px] leading-snug text-fg-2">{t.description}</p>}
              </div>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action.onClick()
                    dismiss(t.id)
                  }}
                  className="shrink-0 rounded-md px-2 py-1 text-[14px] font-semibold text-fg underline-offset-4 hover:underline"
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss"
                className="-m-1 grid h-8 w-8 shrink-0 place-items-center rounded-md text-fg-3 hover:bg-sunken hover:text-fg"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
