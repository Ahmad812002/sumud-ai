import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { THEME_KEY, getInitialTheme } from './initialTheme'

const ThemeContext = createContext(null)

/**
 * One theme for the whole app, held above the router so it survives moving
 * between the marketing site and /app. Writes data-theme on <html>; every
 * colour token in index.css and styles/site.css keys off that attribute.
 */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme(current => {
      const next = current === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_KEY, next) // only an explicit choice is saved
      } catch {
        // storage unavailable: the choice lasts for this visit only
      }
      return next
    })
  }, [])

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}
