import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar, { MobileBars } from './Sidebar'
import ToastProvider from '../app/ToastProvider'

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1080px] px-[var(--gutter)] py-8 lg:py-12" aria-hidden="true">
      <div className="skeleton h-9 w-48" />
      <div className="skeleton mt-3 h-4 w-80 max-w-full" />
      <div className="skeleton mt-10 h-64 w-full rounded-[var(--r-lg)]" />
    </div>
  )
}

export default function AppLayout() {
  const { pathname } = useLocation()

  // New page, new start: scroll to top and move focus to the page for screen readers.
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('app-main')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    // Toasts render inside .app so they pick up the dark theme and mobile spacing.
    <div className="app min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <ToastProvider>
        <a href="#app-main" className="skip-link">Skip to content</a>
        <Sidebar />
        <div className="min-w-0">
          <MobileBars />
          <main id="app-main" tabIndex={-1} className="pb-[var(--app-bottom)] outline-none">
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </ToastProvider>
    </div>
  )
}
