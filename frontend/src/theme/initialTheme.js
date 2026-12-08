// Same key the themes branch used, so returning users keep their choice.
// index.html reads this key too, before React loads, to avoid a flash.
export const THEME_KEY = 'sumud-theme'

export const DEFAULT_THEME = 'light'

function readStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null // private mode or blocked storage
  }
}

/**
 * Light is the brand default. A saved choice from the toggle always wins.
 * We deliberately ignore the OS setting: the inline script in index.html
 * applies the same rule (saved value, else the light default already on <html>),
 * so the first paint and React always agree and nothing flashes.
 */
export function getInitialTheme() {
  return readStoredTheme() ?? DEFAULT_THEME
}
