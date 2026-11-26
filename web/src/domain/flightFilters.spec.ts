import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import { DEFAULT_FILTERS, matchesFilters } from './flightFilters'

const unknownBagFlight = makeFlight({
  legs: makeFlight().legs.map((leg) => ({ ...leg, airline: { code: 'ZZ', name: 'Unknown' } })),
})

describe('flightFilters', () => {
  it('has defaults of up to one stop without bag requirement', () => {
    expect(DEFAULT_FILTERS).toEqual({ stops: 'upToOne', bagIncluded: false })
  })

  it('filters by stops', () => {
    const oneStop: Flight = makeFlight({ stops: 1 })
    expect(matchesFilters(oneStop, { stops: 'direct', bagIncluded: false })).toBe(false)
    expect(matchesFilters(oneStop, { stops: 'upToOne', bagIncluded: false })).toBe(true)
  })

  it('rejects flights with unknown bag when bag is required', () => {
    expect(matchesFilters(unknownBagFlight, { stops: 'upToOne', bagIncluded: true })).toBe(false)
    expect(matchesFilters(unknownBagFlight, { stops: 'upToOne', bagIncluded: false })).toBe(true)
  })
})
