import { DEFAULT_STOPS_FILTER, isStopsFilter, matchesStops } from './stopsFilter'

describe('stopsFilter', () => {
  it('direct only accepts flights without stops', () => {
    expect(matchesStops({ stops: 0 }, 'direct')).toBe(true)
    expect(matchesStops({ stops: 1 }, 'direct')).toBe(false)
  })

  it('upToOne accepts zero or one stop', () => {
    expect(matchesStops({ stops: 0 }, 'upToOne') && matchesStops({ stops: 1 }, 'upToOne')).toBe(true)
    expect(matchesStops({ stops: 2 }, 'upToOne')).toBe(false)
  })

  it('recognizes valid filter values', () => {
    expect(isStopsFilter('direct')).toBe(true)
    expect(isStopsFilter('upToOne')).toBe(true)
    expect(isStopsFilter('x')).toBe(false)
  })

  it('defaults to upToOne', () => {
    expect(DEFAULT_STOPS_FILTER).toBe('upToOne')
  })
})
