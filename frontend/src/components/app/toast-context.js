import { createContext, useContext } from 'react'

export const ToastContext = createContext(null)

/**
 * toast({ tone: 'success' | 'error' | 'info', title, description?, action?: { label, onClick } })
 * Errors stay a little longer than confirmations; an action keeps it up long enough to use.
 */
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
