import { act, renderHook } from '@testing-library/react'
import { THEME_STORAGE_KEY } from '../design-system/theme/theme'
import { useTheme } from './useTheme'

type ColorSchemeListener = (event: Pick<MediaQueryListEvent, 'matches'>) => void

const colorSchemeListeners = new Set<ColorSchemeListener>()

const stubMatchMedia = (prefersDark: boolean, reducedMotion: boolean): void => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('prefers-color-scheme') ? prefersDark : reducedMotion,
      media: query,
      addEventListener: (_: string, listener: ColorSchemeListener) => colorSchemeListeners.add(listener),
      removeEventListener: (_: string, listener: ColorSchemeListener) => colorSchemeListeners.delete(listener),
    })),
  )
}

const changeSystemTheme = (prefersDark: boolean): void => {
  act(() => colorSchemeListeners.forEach((listener) => listener({ matches: prefersDark })))
}

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    stubMatchMedia(false, false)
  })

  afterEach(() => {
    colorSchemeListeners.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    Reflect.deleteProperty(document, 'startViewTransition')
  })

  it('applies the initial theme to the document', () => {
    stubMatchMedia(true, false)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('toggles, persists and applies the theme without view transitions support', () => {
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('does not store until the user toggles', () => {
    stubMatchMedia(true, false)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    act(() => result.current.toggleTheme())
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('follows OS changes while nothing is stored', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
    changeSystemTheme(true)
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    changeSystemTheme(false)
    expect(result.current.theme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('stops following the OS once the user chooses', () => {
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme())
    changeSystemTheme(false)
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('stored choice wins over OS', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    stubMatchMedia(true, false)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    changeSystemTheme(true)
    expect(result.current.theme).toBe('light')
  })

  it('works when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('dark')
  })

  it('runs a view transition from the origin when supported', () => {
    const startViewTransition = vi.fn((update: () => void) => update())
    Object.defineProperty(document, 'startViewTransition', { value: startViewTransition, configurable: true })
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme({ x: 10, y: 20 }))
    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(document.documentElement.style.getPropertyValue('--vt-x')).toBe('10px')
    expect(document.documentElement.style.getPropertyValue('--vt-y')).toBe('20px')
    expect(result.current.theme).toBe('dark')
  })

  it('skips the view transition with reduced motion', () => {
    stubMatchMedia(false, true)
    const startViewTransition = vi.fn((update: () => void) => update())
    Object.defineProperty(document, 'startViewTransition', { value: startViewTransition, configurable: true })
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme({ x: 1, y: 2 }))
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(result.current.theme).toBe('dark')
  })
})
