import { NavLink, Link } from 'react-router-dom'
import { ArrowUpRight, Briefcase, LayoutDashboard, MessageSquare, Settings } from 'lucide-react'
import Wordmark from '../ui/Wordmark'
import ThemeToggle from '../ui/ThemeToggle'

const appNav = [
  { path: '/app', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, end: true },
  { path: '/app/scorer', label: 'Job Scorer', short: 'Score', icon: Briefcase },
  { path: '/app/chat', label: 'Chat', short: 'Chat', icon: MessageSquare },
  { path: '/app/settings', label: 'Documents', short: 'Documents', icon: Settings },
]

const iconButton =
  'grid h-10 w-10 place-items-center rounded-[var(--r-sm)] text-fg-2 hover:bg-sunken hover:text-fg'

/** Desktop sidebar (lg and up). */
export default function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col border-r border-hairline bg-bg px-4 py-5 lg:flex">
      <Wordmark to="/app" className="px-2" />

      <nav aria-label="Workspace" className="mt-10 flex flex-col gap-1">
        {appNav.map(({ path, label, icon: Icon, end }) => (
          <NavLink key={path} to={path} end={end} className="app-nav-link">
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex items-center justify-between border-t border-hairline pt-4">
        <Link to="/" className="app-nav-link flex-1">
          <ArrowUpRight size={16} aria-hidden="true" />
          Sumud website
        </Link>
        <ThemeToggle className={iconButton} />
      </div>
    </aside>
  )
}

/** Small screens: slim top bar plus a bottom tab bar within thumb reach. */
export function MobileBars() {
  return (
    <>
      <header className="sticky top-0 z-30 flex h-[var(--app-top)] items-center justify-between border-b border-hairline bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-4 backdrop-blur-xl lg:hidden">
        <Wordmark to="/app" />
        <div className="flex items-center gap-1">
          <ThemeToggle className={iconButton} />
          <Link to="/" aria-label="Sumud website" className={iconButton}>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <nav
        aria-label="Workspace"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {appNav.map(({ path, short, icon: Icon, end }) => (
          <NavLink key={path} to={path} end={end} className="app-tab">
            <Icon size={20} aria-hidden="true" />
            {short}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
