import { barHeightPercent, levelThresholds, priceLevel } from './priceLevel'

describe('levelThresholds and priceLevel', () => {
  it('splits prices in terciles', () => {
    const thresholds = levelThresholds([500, 600, 700])!
    expect([500, 600, 700].map((price) => priceLevel(price, thresholds))).toEqual(['low', 'mid', 'high'])
  })

  it('handles a single price', () => {
    expect(priceLevel(500, levelThresholds([500])!)).toBe('low')
  })

  it('marks equal prices as low', () => {
    const thresholds = levelThresholds([500, 500, 500])!
    expect([500, 500, 500].map((price) => priceLevel(price, thresholds))).toEqual(['low', 'low', 'low'])
  })

  it('does not depend on input order', () => {
    const thresholds = levelThresholds([700, 500, 600])!
    expect(thresholds).toEqual({ low: 500, mid: 600 })
  })

  it('returns null without prices', () => {
    expect(levelThresholds([])).toBeNull()
  })
})

describe('barHeightPercent', () => {
  it('maps prices to a 15-100 range and null to 4', () => {
    expect(barHeightPercent(null, 500, 700)).toBe(4)
    expect(barHeightPercent(500, 500, 700)).toBe(15)
    expect(barHeightPercent(700, 500, 700)).toBe(100)
  })

  it('returns 100 when min equals max', () => {
    expect(barHeightPercent(600, 600, 600)).toBe(100)
  })
})
