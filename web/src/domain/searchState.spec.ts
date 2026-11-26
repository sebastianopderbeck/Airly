import { DEFAULT_FILTERS } from './flightFilters'
import { parseSearchState, searchableDestination, serializeSearchState } from './searchState'
import type { SearchState } from './searchState'

const today = new Date(2026, 10, 26)

const sample: SearchState = {
  from: 'EZE',
  to: 'MAD',
  month: '2027-03',
  filters: { stops: 'direct', bagIncluded: true },
  view: 'chart',
  currency: 'ARS',
  day: '2027-03-06',
}

describe('searchState', () => {
  it('defaults on empty query', () => {
    expect(parseSearchState('', today)).toEqual({
      from: 'BUE',
      to: null,
      month: '2026-11',
      filters: DEFAULT_FILTERS,
      view: 'calendar',
      currency: 'USD',
      day: null,
    })
  })

  it('round-trips through serialize and parse', () => {
    expect(parseSearchState(serializeSearchState(sample), today)).toEqual(sample)
  })

  it('omits to and day when null', () => {
    const query = new URLSearchParams(serializeSearchState({ ...sample, to: null, day: null }))
    expect(query.has('to')).toBe(false)
    expect(query.has('day')).toBe(false)
    expect(query.get('bag')).toBe('1')
    expect(query.get('stops')).toBe('direct')
  })

  it('normalizes months outside the allowed range', () => {
    expect(parseSearchState('month=2020-01', today).month).toBe('2026-11')
    expect(parseSearchState('month=2027-11', today).month).toBe('2026-11')
    expect(parseSearchState('month=garbage', today).month).toBe('2026-11')
    expect(parseSearchState('month=2027-03', today).month).toBe('2027-03')
  })

  it('normalizes invalid filters, view and currency', () => {
    expect(parseSearchState('stops=x', today).filters.stops).toBe('upToOne')
    expect(parseSearchState('bag=1', today).filters.bagIncluded).toBe(true)
    expect(parseSearchState('bag=yes', today).filters.bagIncluded).toBe(false)
    expect(parseSearchState('view=pie', today).view).toBe('calendar')
    expect(parseSearchState('cur=EUR', today).currency).toBe('USD')
  })

  it('drops a day outside the selected month or malformed', () => {
    expect(parseSearchState('month=2027-03&day=2027-04-02', today).day).toBeNull()
    expect(parseSearchState('month=2027-03&day=2027-03-32', today).day).toBeNull()
    expect(parseSearchState('month=2027-03&day=2027-03-10', today).day).toBe('2027-03-10')
  })

  it('normalizes airport codes and falls back on invalid ones', () => {
    expect(parseSearchState('from=eze&to=mad', today)).toMatchObject({ from: 'EZE', to: 'MAD' })
    expect(parseSearchState('from=&to=%00', today)).toMatchObject({ from: 'BUE', to: null })
  })

  it('accepts a leading question mark', () => {
    expect(parseSearchState('?view=chart', today).view).toBe('chart')
  })
})

describe('searchableDestination', () => {
  it('returns the destination when it differs from the origin', () => {
    expect(searchableDestination('BUE', 'MAD')).toBe('MAD')
  })

  it('returns null without a destination', () => {
    expect(searchableDestination('BUE', null)).toBeNull()
  })

  it('returns null when the destination equals the origin', () => {
    expect(searchableDestination('BUE', 'BUE')).toBeNull()
  })
})
