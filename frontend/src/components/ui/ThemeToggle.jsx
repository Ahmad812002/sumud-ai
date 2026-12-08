import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../theme/ThemeProvider'

/** Icon button; the label names the theme you will get, not the one you have. */
export default function ThemeToggle({ className = 'theme-toggle' }) {
  const { theme, toggleTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      className={className}
      onClick={toggleTheme}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  )
}
