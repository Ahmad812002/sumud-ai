/**
 * The signed-in session, outside React so the API layer can read it too.
 * "Keep me signed in" uses localStorage; otherwise the session ends with the tab.
 *
 * Session: { access_token, refresh_token, user_id, email, demo? }
 */
const KEY = 'sumud:session'
const listeners = new Set()

function read() {
  for (const storage of ['localStorage', 'sessionStorage']) {
    try {
      const saved = JSON.parse(window[storage].getItem(KEY))
      if (saved?.user_id) return { session: saved, storage }
    } catch {
      // blocked storage or a damaged value: treat as signed out
    }
  }
  return { session: null, storage: 'localStorage' }
}

let current = read()

function write(session, storage) {
  current = { session, storage }
  try {
    window.localStorage.removeItem(KEY)
    window.sessionStorage.removeItem(KEY)
    if (session) window[storage].setItem(KEY, JSON.stringify(session))
  } catch {
    // storage blocked: the session lasts until the page closes
  }
  listeners.forEach(notify => notify())
}

export const getSession = () => current.session
export const startSession = (session, remember = true) => write(session, remember ? 'localStorage' : 'sessionStorage')
export const updateSession = changes => current.session && write({ ...current.session, ...changes }, current.storage)

// Why the last session ended ('expired' | 'signed-out'), so the sign-in page can explain it.
let endReason = null
export function endSession(reason) {
  endReason = reason
  write(null, current.storage)
}
export const getEndReason = () => endReason
export const clearEndReason = () => {
  endReason = null
}

export function subscribe(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

// Signing in or out in another tab applies here too. sessionStorage sessions are per tab.
window.addEventListener('storage', e => {
  if (e.key !== KEY || current.storage === 'sessionStorage') return
  current = read()
  listeners.forEach(notify => notify())
})
