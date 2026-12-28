import { useCallback, useSyncExternalStore } from 'react'
import { getSession } from '../services/session'

/**
 * Small per-account collections kept in this browser (applications, past scores,
 * chat). The backend has no endpoints for them yet; keeping every read and write
 * in this file means moving them to the server later changes one place.
 */
const listeners = new Set()
const cache = new Map() // key -> { raw, value }, so React gets a stable object between changes

const keyFor = name => `sumud:${getSession()?.user_id ?? 'guest'}:${name}`
const notifyAll = () => listeners.forEach(notify => notify())

/** Lists stay lists: anything else under that key would crash the page that reads it. */
function repair(value, fallback) {
  if (!Array.isArray(fallback)) return value
  return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') : fallback
}

export function readStored(name, fallback) {
  const key = keyFor(name)
  const cached = cache.get(key)
  if (cached?.unsaved) return cached.value // storage is blocked or full: this visit's copy is the truth
  let raw = null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return cached?.value ?? fallback
  }
  if (cached && cached.raw === raw) return cached.value
  let value = fallback
  try {
    if (raw !== null) value = repair(JSON.parse(raw), fallback)
  } catch {
    // damaged value: start again rather than crash the page
  }
  cache.set(key, { raw, value })
  return value
}

/** Returns false when the browser refused to save (full or blocked storage). */
export function writeStored(name, value) {
  const key = keyFor(name)
  const raw = JSON.stringify(value)
  let saved = true
  try {
    localStorage.setItem(key, raw)
  } catch {
    saved = false
  }
  cache.set(key, { raw, value, unsaved: !saved })
  notifyAll()
  return saved
}

function subscribe(notify) {
  const onStorage = e => e.key?.startsWith('sumud:') && notify()
  listeners.add(notify)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(notify)
    window.removeEventListener('storage', onStorage)
  }
}

/** [value, setValue]. `fallback` must be a constant defined outside the component. */
export function useStored(name, fallback) {
  const value = useSyncExternalStore(subscribe, () => readStored(name, fallback))
  const setValue = useCallback(
    next => writeStored(name, typeof next === 'function' ? next(readStored(name, fallback)) : next),
    [name, fallback],
  )
  return [value, setValue]
}

const ownKeys = () => {
  const prefix = keyFor('')
  try {
    return Object.keys(localStorage).filter(key => key.startsWith(prefix))
  } catch {
    return []
  }
}

/** Everything stored for this account in this browser: { name: value }. */
export const exportStored = () =>
  Object.fromEntries(ownKeys().map(key => [key.split(':').pop(), readStored(key.split(':').pop(), null)]))

export function clearStored() {
  const prefix = keyFor('')
  ownKeys().forEach(key => localStorage.removeItem(key))
  for (const key of [...cache.keys()]) if (key.startsWith(prefix)) cache.delete(key)
  notifyAll()
}
