import { makeMonth } from '../test/fixtures'
import { STALE_PRICES_NOTICE, afterFailedRefresh, formatFreshness, isProviderBlocked } from './freshness'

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

describe('isProviderBlocked', () => {
  it('recognizes only the Google block', () => {
    expect(isProviderBlocked('PROVIDER_BLOCKED')).toBe(true)
    expect(isProviderBlocked('NETWORK')).toBe(false)
    expect(isProviderBlocked(null)).toBe(false)
  })
})

describe('afterFailedRefresh', () => {
  it('keeps the saved prices and flags them as stale when Google blocks the refresh', () => {
    const month = makeMonth()
    expect(afterFailedRefresh(month, 'PROVIDER_BLOCKED')).toEqual({ ...month, stale: true })
  })

  it('keeps the month untouched for any other failure', () => {
    const month = makeMonth()
    expect(afterFailedRefresh(month, 'NETWORK')).toBe(month)
    expect(afterFailedRefresh(month, 'UNKNOWN')).toBe(month)
  })
})

describe('STALE_PRICES_NOTICE', () => {
  it('explains that the prices shown are the saved ones', () => {
    expect(STALE_PRICES_NOTICE).toBe('Google bloqueó la búsqueda; mostrando precios guardados')
  })
})
