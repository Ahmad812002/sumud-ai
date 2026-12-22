import { Suspense } from 'react'
import { Link, Outlet } from 'react-router-dom'
import Wordmark from '../../components/ui/Wordmark'
import ThemeMenu from '../../components/ui/ThemeMenu'
import ConnectionBar from '../../components/feedback/ConnectionBar'

const link = 'text-fg-2 underline-offset-4 hover:underline'

/** Frame for sign-in and sign-up: wordmark, the page, a quiet footer. */
export default function AuthLayout() {
  return (
    <div className="site flex min-h-dvh flex-col overflow-clip">
      <a href="#main" className="skip-link">Skip to content</a>
      <ConnectionBar />
      <header className="relative z-20 flex h-[var(--nav-h)] items-center justify-between px-[var(--gutter)]">
        <Wordmark />
        <ThemeMenu />
      </header>
      <main id="main" tabIndex={-1} className="relative flex flex-1 outline-none">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="relative z-10 flex flex-wrap gap-x-5 gap-y-1 px-[var(--gutter)] py-5 text-[13.5px]">
        <Link to="/privacy" className={link}>Privacy</Link>
        <Link to="/terms" className={link}>Terms</Link>
        <Link to="/contact" className={link}>Trouble signing in?</Link>
      </footer>
    </div>
  )
}
