import { resolveInitialTheme } from './theme'

describe('resolveInitialTheme', () => {
  it('uses the stored theme when valid', () => {
    expect(resolveInitialTheme('dark', false)).toBe('dark')
    expect(resolveInitialTheme('light', true)).toBe('light')
  })

  it('falls back to the system preference when nothing is stored', () => {
    expect(resolveInitialTheme(null, true)).toBe('dark')
    expect(resolveInitialTheme(null, false)).toBe('light')
  })

  it('ignores invalid stored values', () => {
    expect(resolveInitialTheme('bogus', false)).toBe('light')
    expect(resolveInitialTheme('bogus', true)).toBe('dark')
  })
})
