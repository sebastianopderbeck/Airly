import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { oppositeTheme, resolveInitialTheme, THEME_STORAGE_KEY } from '../design-system/theme/theme'
import type { Theme } from '../design-system/theme/theme'

interface ThemeOrigin {
  x: number
  y: number
}

interface UseThemeResult {
  theme: Theme
  toggleTheme: (origin?: ThemeOrigin) => void
}

const readStoredTheme = (): string | null => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY)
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

const initialTheme = (): Theme => resolveInitialTheme(readStoredTheme(), matches('(prefers-color-scheme: dark)'))

export const useTheme = (): UseThemeResult => {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    storeTheme(theme)
  }, [theme])

  const toggleTheme = useCallback(
    (origin?: ThemeOrigin): void => {
      const next = oppositeTheme(theme)
      const apply = (): void => {
        flushSync(() => setTheme(next))
        document.documentElement.dataset.theme = next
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
