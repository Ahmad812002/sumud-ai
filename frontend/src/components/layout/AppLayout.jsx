import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar, { MobileBars } from './Sidebar'
import CommandPalette from './CommandPalette'
import ToastProvider from '../app/ToastProvider'
import ConnectionBar from '../feedback/ConnectionBar'
import ErrorBoundary from '../feedback/ErrorBoundary'
import { useSession } from '../../auth/useSession'

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-[var(--gutter)] py-8 lg:py-12" aria-hidden="true">
      <div className="skeleton h-9 w-48" />
      <div className="skeleton mt-3 h-4 w-80 max-w-full" />
      <div className="skeleton mt-10 h-64 w-full rounded-[var(--r-lg)]" />
    </div>
  )
}

/** Always visible in the demo, so sample data is never mistaken for the visitor's own. */
function DemoBar() {
  const session = useSession()
  const navigate = useNavigate()
  if (!session?.demo) return null
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 bg-band px-4 py-2 text-center text-[13.5px] text-on-band">
      <span>
        You’re looking at sample data.<span className="max-sm:hidden"> Nothing here is sent anywhere.</span>
      </span>
      <button type="button" onClick={() => navigate('/signup')} className="font-semibold underline underline-offset-4">
        Use your own<span className="max-sm:hidden"> documents</span>
      </button>
    </p>
  )
}

export default function AppLayout() {
  const { pathname } = useLocation()
  const [searching, setSearching] = useState(false)

  // New page, new start: scroll to top and move focus to the page for screen readers.
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('app-main')?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearching(open => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    // Toasts render inside .app so they pick up its type and mobile spacing.
    <div className="app min-h-dvh lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
      <ToastProvider>
        <a href="#app-main" className="skip-link">Skip to content</a>
        <Sidebar onSearch={() => setSearching(true)} />
        <div className="flex min-h-dvh min-w-0 flex-col">
          <ConnectionBar />
          <DemoBar />
          <MobileBars onSearch={() => setSearching(true)} />
          <main id="app-main" tabIndex={-1} className="relative flex-1 pb-[var(--app-bottom)] outline-none">
            <ErrorBoundary key={pathname}>
              <Suspense fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
        {searching && <CommandPalette onClose={() => setSearching(false)} />}
      </ToastProvider>
    </div>
  )
}
