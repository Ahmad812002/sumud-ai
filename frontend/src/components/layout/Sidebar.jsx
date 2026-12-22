import { Link, NavLink } from 'react-router-dom'
import { LogOut, Search, Settings } from 'lucide-react'
import Wordmark from '../ui/Wordmark'
import ThemeMenu from '../ui/ThemeMenu'
import { APP_NAV } from './nav'
import { useSession } from '../../auth/useSession'
import { useSignOut } from '../../auth/useSignOut'
import { useApplications } from '../../lib/applications'

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

/** Desktop sidebar (lg and up). */
export default function Sidebar({ onSearch }) {
  const session = useSession()
  const signOut = useSignOut()
  const { followUps } = useApplications()

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-hairline px-4 py-5 lg:flex">
      <Wordmark to="/app" className="px-2" />

      <button
        type="button"
        onClick={onSearch}
        className="mt-8 flex h-10 items-center gap-2.5 rounded-[var(--r-sm)] bg-surface px-3 text-[14px] text-fg-3 shadow-[inset_0_0_0_1px_var(--hairline)] hover:text-fg"
      >
        <Search size={16} aria-hidden="true" />
        <span className="flex-1 text-left">Find or do…</span>
        <kbd className="font-body text-[12px]">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <nav aria-label="Workspace" className="mt-4 flex flex-col gap-1">
        {APP_NAV.map(({ path, label, icon: Icon, end }) => (
          <NavLink key={path} to={path} end={end} className="app-nav-link">
            <Icon size={18} aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {path === '/app/applications' && followUps.length > 0 && (
              <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[12px] font-semibold text-on-accent">
                {followUps.length}<span className="sr-only"> to follow up</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex items-end gap-1 border-t border-hairline pt-4">
        <p className="min-w-0 flex-1 px-2 text-[13px] leading-snug text-fg-3">
          {session?.demo ? 'Sample account' : 'Signed in as'}
          <span className="block truncate text-fg" title={session?.email}>{session?.email}</span>
        </p>
        <ThemeMenu up />
        <button type="button" className="icon-btn" onClick={() => signOut()} aria-label="Sign out" title="Sign out">
          <LogOut size={17} aria-hidden="true" />
        </button>
      </div>
    </aside>
  )
}

/** Small screens: slim top bar plus a bottom tab bar within thumb reach. */
export function MobileBars({ onSearch }) {
  return (
    <>
      <header className="sticky top-0 z-30 flex h-[var(--app-top)] items-center justify-between border-b border-hairline bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] pl-4 pr-2 backdrop-blur-xl lg:hidden">
        <Wordmark to="/app" />
        <div className="flex items-center">
          <button type="button" className="icon-btn" onClick={onSearch} aria-label="Find or do something">
            <Search size={18} aria-hidden="true" />
          </button>
          <ThemeMenu />
          <Link to="/app/settings" className="icon-btn" aria-label="Settings">
            <Settings size={18} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <nav
        aria-label="Workspace"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-[color-mix(in_srgb,var(--bg)_94%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {APP_NAV.filter(item => item.tab).map(({ path, label, short = label, icon: Icon, end }) => (
          <NavLink key={path} to={path} end={end} className="app-tab">
            <Icon size={20} aria-hidden="true" />
            {short}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
