import { useSyncExternalStore } from 'react'
import { WifiOff } from 'lucide-react'

function subscribe(notify) {
  window.addEventListener('online', notify)
  window.addEventListener('offline', notify)
  return () => {
    window.removeEventListener('online', notify)
    window.removeEventListener('offline', notify)
  }
}

/** Shows while the device is offline, before anyone presses a button that can't work. */
export default function ConnectionBar() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine)
  return (
    <div role="status">
      {!online && (
        <p className="flex items-center justify-center gap-2 bg-fg px-4 py-2 text-[13.5px] font-medium text-bg">
          <WifiOff size={15} aria-hidden="true" /> You’re offline. You can keep writing; scoring and chat need a connection.
        </p>
      )}
    </div>
  )
}
