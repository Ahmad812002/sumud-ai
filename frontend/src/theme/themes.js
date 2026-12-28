/**
 * Theme registry. Colours live in styles/themes.css under [data-theme="<id>"];
 * `swatch` only feeds the previews in the picker: [ground, surface, text, accent, highlight].
 */
export const THEMES = [
  { id: 'grove', name: 'Grove', scheme: 'light', note: 'Olive leaves, seen from below', swatch: ['#eef1e8', '#ffffff', '#1c2318', '#3d5229', '#4a2a45'] },
  { id: 'paper', name: 'Paper', scheme: 'light', note: 'White, ink and nothing else', swatch: ['#ffffff', '#f6f6f4', '#0c0c0d', '#0c0c0d', '#c8102e'] },
  { id: 'jaffa', name: 'Jaffa', scheme: 'light', note: 'The orange, and its crate', swatch: ['#fff4e6', '#ffffff', '#2b1a0c', '#b8420a', '#2f6b3c'] },
  { id: 'night', name: 'Night', scheme: 'dark', note: 'Easy on the eyes after hours', swatch: ['#0e0e10', '#17171a', '#f2f2f0', '#f2f2f0', '#3fbf7f'] },
  { id: 'hebron', name: 'Hebron glass', scheme: 'dark', note: 'Blown glass, deep blue', swatch: ['#0a1830', '#112343', '#e8f0fb', '#62c7dc', '#f0b24a'] },
  { id: 'tatreez', name: 'Tatreez', scheme: 'dark', note: 'Red thread on black cloth', swatch: ['#170d10', '#231418', '#f8ecec', '#ff7482', '#e8b65a'] },
]

export const THEME_KEY = 'sumud-theme'
export const AUTO = 'auto' // follows the device: Grove by day, Night after dark

const ids = new Set(THEMES.map(t => t.id))
// Choices saved before there were six themes.
const LEGACY = { light: 'paper', dark: 'night' }

export const DEFAULT_THEME = 'grove'
export const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

export function readChoice() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    const choice = LEGACY[saved] ?? saved
    return choice === AUTO || ids.has(choice) ? choice : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME // private mode or blocked storage
  }
}

export const resolveTheme = choice => (choice === AUTO ? (darkQuery().matches ? 'night' : 'grove') : choice)
export const getTheme = id => THEMES.find(t => t.id === id)
