export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'airly.theme'

export const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

export const chosenTheme = (stored: string | null): Theme | null =>
  stored === 'light' || stored === 'dark' ? stored : null

export const resolveTheme = (chosen: Theme | null, prefersDark: boolean): Theme => {
  if (chosen !== null) return chosen
  return prefersDark ? 'dark' : 'light'
}

export const oppositeTheme = (theme: Theme): Theme => (theme === 'light' ? 'dark' : 'light')
