import { useId } from 'react'
import { useTheme } from '../../theme/ThemeProvider'
import { AUTO, THEMES, getTheme } from '../../theme/themes'

/** A small drawing of the app in that theme's colours. */
function Preview({ swatch: [ground, surface, text, accent, highlight], className = '' }) {
  return (
    <svg viewBox="0 0 120 64" preserveAspectRatio="xMinYMid slice" className={`block w-full ${className}`} aria-hidden="true">
      <rect width="120" height="64" fill={ground} />
      <rect x="10" y="12" width="20" height="4" rx="2" fill={text} />
      <rect x="10" y="22" width="14" height="3" rx="1.5" fill={text} opacity="0.35" />
      <rect x="10" y="29" width="16" height="3" rx="1.5" fill={text} opacity="0.35" />
      <rect x="42" y="10" width="68" height="64" rx="6" fill={surface} />
      <rect x="50" y="19" width="30" height="4" rx="2" fill={text} />
      <rect x="50" y="28" width="46" height="3" rx="1.5" fill={text} opacity="0.35" />
      <rect x="50" y="42" width="24" height="9" rx="3" fill={accent} />
      <circle cx="99" cy="46" r="5" fill={highlight} />
    </svg>
  )
}

/** Full picker for the settings page. Radio buttons underneath, so arrow keys work. */
export default function ThemePicker() {
  const { choice, setChoice } = useTheme()
  const name = useId()
  const radio = id => (
    <input type="radio" name={name} value={id} className="sr-only" checked={choice === id} onChange={() => setChoice(id)} />
  )
  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {THEMES.map(theme => (
          <label key={theme.id} className="theme-option">
            {radio(theme.id)}
            <Preview swatch={theme.swatch} />
            <span className="block px-3.5 py-3">
              <span className="block text-[14.5px] font-semibold text-fg">{theme.name}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-fg-3">{theme.note}</span>
            </span>
          </label>
        ))}
        <label className="theme-option col-span-2 flex items-stretch md:col-span-3">
          {radio(AUTO)}
          <span className="flex w-28 shrink-0">
            <Preview swatch={getTheme('grove').swatch} className="h-full min-w-0 flex-1" />
            <Preview swatch={getTheme('night').swatch} className="h-full min-w-0 flex-1" />
          </span>
          <span className="block px-3.5 py-3">
            <span className="block text-[14.5px] font-semibold text-fg">Match my device</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-fg-3">Grove in light mode, Night in dark mode</span>
          </span>
        </label>
      </div>
    </fieldset>
  )
}
