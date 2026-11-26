import {
  REFRESH_FAILED_NOTICE,
  STALE_PRICES_NOTICE,
  formatFreshness,
  freshnessNotice,
  isProviderBlocked,
} from './freshness'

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

describe('freshnessNotice', () => {
  it('has no notice for fresh prices without a failed refresh', () => {
    expect(freshnessNotice(false, null)).toBeNull()
  })

  it('warns that the prices are saved when the month came back stale', () => {
    expect(freshnessNotice(true, null)).toBe(STALE_PRICES_NOTICE)
  })

  it('blames Google when the refresh was blocked', () => {
    expect(freshnessNotice(false, 'PROVIDER_BLOCKED')).toBe(STALE_PRICES_NOTICE)
  })

  it('says the refresh failed for any other error', () => {
    expect(freshnessNotice(false, 'NETWORK')).toBe(REFRESH_FAILED_NOTICE)
    expect(freshnessNotice(false, 'UNKNOWN')).toBe(REFRESH_FAILED_NOTICE)
  })

  it('reports the latest failed refresh over an older stale month', () => {
    expect(freshnessNotice(true, 'NETWORK')).toBe(REFRESH_FAILED_NOTICE)
  })
})

describe('STALE_PRICES_NOTICE', () => {
  it('explains that the prices shown are the saved ones', () => {
    expect(STALE_PRICES_NOTICE).toBe('Google bloqueó la búsqueda; mostrando precios guardados')
  })
})

describe('REFRESH_FAILED_NOTICE', () => {
  it('says the refresh failed and the saved prices are kept', () => {
    expect(REFRESH_FAILED_NOTICE).toBe('No se pudo actualizar; mostrando precios guardados')
  })
})
