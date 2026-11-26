import { chosenTheme, oppositeTheme, resolveTheme } from './theme'

describe('chosenTheme', () => {
  it('keeps a valid stored theme', () => {
    expect(chosenTheme('dark')).toBe('dark')
    expect(chosenTheme('light')).toBe('light')
  })

  it('treats a missing or invalid value as no choice', () => {
    expect(chosenTheme(null)).toBeNull()
    expect(chosenTheme('bogus')).toBeNull()
  })
})

describe('resolveTheme', () => {
  it('uses the chosen theme over the system preference', () => {
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('light', true)).toBe('light')
  })

  it('falls back to the system preference when nothing is chosen', () => {
    expect(resolveTheme(null, true)).toBe('dark')
    expect(resolveTheme(null, false)).toBe('light')
  })
})

describe('oppositeTheme', () => {
  it('swaps light and dark', () => {
    expect(oppositeTheme('light')).toBe('dark')
    expect(oppositeTheme('dark')).toBe('light')
  })
})
