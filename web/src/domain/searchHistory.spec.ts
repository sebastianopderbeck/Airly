import { historyModeFor } from './searchHistory'

describe('historyModeFor', () => {
  it('pushes when the patch changes from, to or month', () => {
    expect(historyModeFor({ from: 'MAD' })).toBe('push')
    expect(historyModeFor({ to: 'MAD' })).toBe('push')
    expect(historyModeFor({ month: '2026-12' })).toBe('push')
    expect(historyModeFor({ month: '2026-12', view: 'chart' })).toBe('push')
  })

  it('replaces for filters, view, currency and day', () => {
    expect(historyModeFor({ view: 'chart' })).toBe('replace')
    expect(historyModeFor({ currency: 'ARS' })).toBe('replace')
    expect(historyModeFor({ day: '2026-11-27' })).toBe('replace')
    expect(historyModeFor({ filters: { stops: 'direct', bagIncluded: true } })).toBe('replace')
  })
})
