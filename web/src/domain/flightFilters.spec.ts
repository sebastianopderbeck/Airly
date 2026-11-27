import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import { DEFAULT_FILTERS, matchesFilters } from './flightFilters'

const unknownBagFlight = makeFlight({
  legs: makeFlight().legs.map((leg) => ({ ...leg, airline: { code: 'ZZ', name: 'Unknown' } })),
})

describe('flightFilters', () => {
  it('has defaults of up to one stop without bag pricing', () => {
    expect(DEFAULT_FILTERS).toEqual({ stops: 'upToOne', withBag: false })
  })

  it('filters by stops', () => {
    const oneStop: Flight = makeFlight({ stops: 1 })
    expect(matchesFilters(oneStop, { stops: 'direct', withBag: false })).toBe(false)
    expect(matchesFilters(oneStop, { stops: 'upToOne', withBag: false })).toBe(true)
  })

  it('does not exclude flights when pricing with bag', () => {
    expect(matchesFilters(unknownBagFlight, { stops: 'upToOne', withBag: true })).toBe(true)
    expect(matchesFilters(unknownBagFlight, { stops: 'upToOne', withBag: false })).toBe(true)
  })
})
