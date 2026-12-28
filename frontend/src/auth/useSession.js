import { useSyncExternalStore } from 'react'
import { getSession, subscribe } from '../services/session'

/** The current session, or null when signed out. Updates when it changes in any tab. */
export const useSession = () => useSyncExternalStore(subscribe, getSession)
