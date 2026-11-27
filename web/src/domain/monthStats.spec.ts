import { monthStats } from './monthStats'
import type { DaySummary } from './monthPrices'

const summary = (minPrice: number | null): DaySummary => ({
  date: '2027-03-01',
  state: minPrice === null ? 'none' : 'ok',
  minPrice,
  flights: [],
  unpricedFlights: [],
})

describe('monthStats', () => {
  it('computes the minimum, the rounded average and the maximum of the priced days', () => {
    expect(monthStats([summary(664), summary(null), summary(1000), summary(1655)])).toEqual({
      min: 664,
      average: 1106,
      max: 1655,
    })
  })

  it('returns null when no day has a price', () => {
    expect(monthStats([summary(null), summary(null)])).toBeNull()
    expect(monthStats([])).toBeNull()
  })
})
