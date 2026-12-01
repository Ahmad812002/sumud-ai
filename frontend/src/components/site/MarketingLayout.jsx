import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import SiteNav from './SiteNav'
import SiteFooter from './SiteFooter'

/** Scroll to #hash targets after navigation, or to the top on a new page. */
function useScrollRestoration() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])
}

export default function MarketingLayout() {
  useScrollRestoration()

  return (
    <div className="site flex min-h-dvh flex-col bg-bg text-fg">
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteNav />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {/* min-height keeps the footer from jumping up while a lazy page loads */}
        <Suspense fallback={<div className="min-h-[80dvh]" />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  )
}
