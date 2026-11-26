import { formatFreshness } from './freshness'

const now = new Date('2026-11-26T18:00:00Z')

describe('formatFreshness', () => {
  it('returns null without a fetch time', () => {
    expect(formatFreshness(null, now)).toBeNull()
  })

  it('reports just updated under one minute', () => {
    expect(formatFreshness('2026-11-26T17:59:40Z', now)).toBe('Precios recién actualizados')
  })

  it('reports minutes under one hour', () => {
    expect(formatFreshness('2026-11-26T17:35:00Z', now)).toBe('Precios de hace 25 min')
  })

  it('reports whole hours from one hour on', () => {
    expect(formatFreshness('2026-11-26T15:10:00Z', now)).toBe('Precios de hace 2 h')
  })

  it('treats future timestamps as just updated', () => {
    expect(formatFreshness('2026-11-26T18:05:00Z', now)).toBe('Precios recién actualizados')
  })
})
