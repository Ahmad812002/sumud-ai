import { useState, useSyncExternalStore } from 'react'
import { resendConfirmation } from '../../services/api'

const WAIT_MS = 60_000 // by default Supabase sends an address at most one email a minute

// When each address was last sent an email. Kept outside React, so the wait still
// counts after moving between sign-up and sign-in.
const lastSent = new Map()
const key = email => email.trim().toLowerCase()

/** Call when an email has just gone out some other way, such as signing up. */
export const startWait = email => lastSent.set(key(email), Date.now())

function secondsLeft(email, sentAt) {
  const last = Math.max(sentAt, lastSent.get(key(email)) ?? 0)
  return Math.max(0, Math.ceil((last + WAIT_MS - Date.now()) / 1000))
}

function everySecond(notify) {
  const timer = setInterval(notify, 1000)
  return () => clearInterval(timer)
}

/**
 * Asks for a new confirmation email. `wait` counts down the seconds until the next one is allowed.
 * `sentAt` is when the last one went out, for a page that remembers it across a reload.
 */
export function useResend(email, sentAt = 0) {
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [failure, setFailure] = useState(null)
  const wait = useSyncExternalStore(everySecond, () => secondsLeft(email, sentAt))

  /** Resolves to true when the request was accepted. */
  const send = async () => {
    if (busy || wait > 0) return false
    setBusy(true)
    setSent(false)
    setFailure(null)
    try {
      await resendConfirmation(email.trim())
      startWait(email)
      setSent(true)
      return true
    } catch (err) {
      if (err.code === 'TOO_MANY_REQUESTS') startWait(email)
      setFailure(err)
      return false
    } finally {
      setBusy(false)
    }
  }

  return { send, wait, busy, sent, failure }
}
