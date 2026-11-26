import indexHtml from '../../index.html?raw'
import { DARK_SCHEME_QUERY, THEME_STORAGE_KEY } from '../design-system/theme/theme'

const themeScript = (): string =>
  new DOMParser().parseFromString(indexHtml, 'text/html').querySelector('head script:not([src])')?.textContent ?? ''

const runThemeScript = (): void => {
  new Function(themeScript())()
}

const stubColorScheme = (prefersDark: boolean): void => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: query === DARK_SCHEME_QUERY && prefersDark, media: query })),
  )
}

describe('index.html theme script', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('applies the stored theme before the app loads', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    stubColorScheme(false)
    runThemeScript()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('follows the OS when nothing is stored', () => {
    stubColorScheme(true)
    runThemeScript()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('ignores an invalid stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'bogus')
    stubColorScheme(false)
    runThemeScript()
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('works when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    stubColorScheme(true)
    runThemeScript()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
