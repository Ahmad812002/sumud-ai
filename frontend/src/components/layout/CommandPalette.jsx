import { useId, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Briefcase, LogOut, Palette, Plus, Search } from 'lucide-react'
import Dialog from '../ui/Dialog'
import { APP_NAV } from './nav'
import { AUTO, THEMES } from '../../theme/themes'
import { useTheme } from '../../theme/ThemeProvider'
import { useSignOut } from '../../auth/useSignOut'
import { useApplications } from '../../lib/applications'

/** Ctrl/Cmd + K: go to a page or an application, change the theme, sign out. */
export default function CommandPalette({ onClose }) {
  const navigate = useNavigate()
  const { setChoice } = useTheme()
  const signOut = useSignOut()
  const { applications } = useApplications()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listId = useId()

  const commands = useMemo(
    () => [
      ...APP_NAV.map(({ path, label, icon }) => ({ group: 'Go to', label, icon, run: () => navigate(path) })),
      { group: 'Do', label: 'Add an application', icon: Plus, words: 'new job', run: () => navigate('/app/applications?new=1') },
      { group: 'Do', label: 'Sign out', icon: LogOut, words: 'log out', run: () => signOut() },
      ...applications.map(app => ({
        group: 'Applications', icon: Briefcase, label: [app.title, app.company].filter(Boolean).join(', ') || 'Untitled job',
        run: () => navigate(`/app/applications?open=${app.id}`),
      })),
      ...[...THEMES, { id: AUTO, name: 'Match my device' }].map(theme => ({
        group: 'Theme', label: theme.name, icon: Palette, words: 'theme colour color dark light mode', run: () => setChoice(theme.id),
      })),
    ],
    [applications, navigate, setChoice, signOut],
  )

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const results = commands.filter(c => {
    const text = `${c.label} ${c.group} ${c.words ?? ''}`.toLowerCase()
    return words.every(word => text.includes(word))
  })
  const current = Math.min(active, results.length - 1)

  const run = command => {
    onClose()
    command.run()
  }

  const onKeyDown = e => {
    if (e.key === 'Enter' && results[current]) {
      e.preventDefault()
      run(results[current])
    }
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (move && results.length) {
      e.preventDefault()
      const next = (current + move + results.length) % results.length
      setActive(next)
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' })
    }
  }

  return (
    <Dialog title="Find or do something" hideHeader variant="top" width="560px" onClose={onClose}>
      <div className="flex items-center gap-3 border-b border-hairline px-4">
        <Search size={18} className="text-fg-3" aria-hidden="true" />
        <input
          autoFocus
          role="combobox"
          aria-label="Find or do something"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results.length ? `${listId}-${current}` : undefined}
          className="h-14 flex-1 bg-transparent text-[16px] text-fg placeholder:text-fg-3 focus-visible:outline-none"
          placeholder="Type a page, a job or a theme"
          value={query}
          onChange={e => { setQuery(e.target.value); setActive(0) }}
          onKeyDown={onKeyDown}
        />
      </div>
      <ul id={listId} role="listbox" aria-label="Results" className="max-h-[min(52vh,420px)] overflow-y-auto p-2">
        {results.map((command, i) => (
          <li key={`${command.group}-${command.label}-${i}`} role="presentation">
            {command.group !== results[i - 1]?.group && <p className="t-label px-2.5 pb-1 pt-3" role="presentation">{command.group}</p>}
            <div
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === current}
              data-active={i === current}
              className="menu-item cursor-pointer"
              onPointerMove={() => i !== current && setActive(i)}
              onClick={() => run(command)}
            >
              <command.icon size={17} className="text-fg-3" aria-hidden="true" />
              <span className="truncate">{command.label}</span>
            </div>
          </li>
        ))}
        {!results.length && <li className="px-3 py-8 text-center text-[14.5px] text-fg-2">Nothing matches “{query}”.</li>}
      </ul>
    </Dialog>
  )
}
