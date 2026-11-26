import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { chosenTheme, DARK_SCHEME_QUERY, oppositeTheme, resolveTheme, THEME_STORAGE_KEY } from '../design-system/theme/theme'
import type { Theme } from '../design-system/theme/theme'

interface ThemeOrigin {
  x: number
  y: number
}

interface UseThemeResult {
  theme: Theme
  toggleTheme: (origin?: ThemeOrigin) => void
}

const readChosenTheme = (): Theme | null => {
  try {
    return chosenTheme(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return null
  }
}

const storeTheme = (theme: Theme): void => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    return
  }
}

const matches = (query: string): boolean => window.matchMedia(query).matches

const prefersDarkScheme = (): boolean => matches(DARK_SCHEME_QUERY)

export const useTheme = (): UseThemeResult => {
  const [chosen, setChosen] = useState<Theme | null>(readChosenTheme)
  const [prefersDark, setPrefersDark] = useState<boolean>(prefersDarkScheme)
  const theme = resolveTheme(chosen, prefersDark)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (chosen !== null) return undefined
    const scheme = window.matchMedia(DARK_SCHEME_QUERY)
    const handleChange = (event: MediaQueryListEvent): void => setPrefersDark(event.matches)
    scheme.addEventListener('change', handleChange)
    return () => scheme.removeEventListener('change', handleChange)
  }, [chosen])

  const toggleTheme = useCallback(
    (origin?: ThemeOrigin): void => {
      const next = oppositeTheme(theme)
      const apply = (): void => {
        flushSync(() => setChosen(next))
        storeTheme(next)
      }
      const canAnimate =
        origin !== undefined &&
        typeof document.startViewTransition === 'function' &&
        !matches('(prefers-reduced-motion: reduce)')
      if (!canAnimate) {
        apply()
        return
      }
      document.documentElement.style.setProperty('--vt-x', `${origin.x}px`)
      document.documentElement.style.setProperty('--vt-y', `${origin.y}px`)
      document.startViewTransition(apply)
    },
    [theme],
  )

  return { theme, toggleTheme }
}
