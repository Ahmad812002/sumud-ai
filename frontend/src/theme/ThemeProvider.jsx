import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AUTO, THEME_KEY, darkQuery, getTheme, readChoice, resolveTheme } from './themes'

const ThemeContext = createContext(null)

/**
 * One theme for the site, the sign-in pages and the app. Writes data-theme on
 * <html>; every colour token in styles/themes.css keys off that attribute.
 * index.html applies the same rule before first paint, so nothing flashes.
 */
export function ThemeProvider({ children }) {
  const [choice, setChoiceState] = useState(readChoice)
  const [theme, setTheme] = useState(() => resolveTheme(choice))

  useEffect(() => {
    const apply = () => setTheme(resolveTheme(choice))
    apply()
    if (choice !== AUTO) return
    const query = darkQuery()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [choice])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getTheme(theme).swatch[0])
  }, [theme])

  const setChoice = useCallback(next => {
    const save = () => {
      setChoiceState(next)
      document.documentElement.dataset.theme = resolveTheme(next) // now, so the transition captures it
    }
    // Cross-fade the whole page where the browser can, instead of snapping.
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(save)
    } else save()
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // storage unavailable: the choice lasts for this visit only
    }
  }, [])

  const value = useMemo(
    () => ({ theme, choice, setChoice, scheme: getTheme(theme).scheme }),
    [theme, choice, setChoice],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}
