import { useCallback } from 'react'
import { signOut } from '../services/api'
import { endSession, getSession } from '../services/session'

/**
 * Signs out here straight away and tells the server in the background: being
 * offline should never keep someone signed in on a shared computer.
 * "All devices" only means something if the server agrees, so that one waits.
 */
export function useSignOut() {
  return useCallback(async (allDevices = false) => {
    if (getSession()?.demo) return endSession('signed-out')
    const request = signOut(allDevices)
    if (allDevices) await request
    else request.catch(() => {})
    // The request picks up the token within this tick; drop it only after that.
    setTimeout(() => endSession('signed-out'))
  }, [])
}
