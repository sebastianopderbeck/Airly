import { makeDay, makeFlight } from '../test/fixtures'
import { DEFAULT_FILTERS } from './flightFilters'
import { cheapestDay, oldestFetchedAt, summarizeMonth } from './monthPrices'
import type { DaySummary } from './monthPrices'

const identity = (flight: { price: number }): number | null => flight.price

describe('summarizeMonth', () => {
  it('maps day statuses to states', () => {
    const days = [
      makeDay({ date: '2027-03-01' }),
      makeDay({ date: '2027-03-02', status: 'empty', flights: [] }),
      makeDay({ date: '2027-03-03', status: 'error', flights: [] }),
      makeDay({ date: '2027-03-04', status: 'past', flights: [], fetchedAt: null }),
    ]
    const states = summarizeMonth(days, DEFAULT_FILTERS, identity).map((summary) => summary.state)
    expect(states).toEqual(['ok', 'none', 'error', 'past'])
  })

  it('marks an ok day as none when no flight passes the filters', () => {
    const days = [makeDay({ flights: [makeFlight({ stops: 1 })] })]
    const [summary] = summarizeMonth(days, { ...DEFAULT_FILTERS, stops: 'direct' }, identity)
    expect(summary?.state).toBe('none')
    expect(summary?.minPrice).toBeNull()
  })

  it('sorts flights ascending without mutating the input and sets minPrice', () => {
    const flights = [
      makeFlight({ id: 'a', price: 700 }),
      makeFlight({ id: 'b', price: 500 }),
      makeFlight({ id: 'c', price: 600 }),
    ]
    const [summary] = summarizeMonth([makeDay({ flights })], DEFAULT_FILTERS, identity)
    expect(summary?.flights.map((flight) => flight.id)).toEqual(['b', 'c', 'a'])
    expect(summary?.minPrice).toBe(500)
    expect(flights.map((flight) => flight.id)).toEqual(['a', 'b', 'c'])
  })

  it('applies toPrice to sort and minPrice', () => {
    const flights = [makeFlight({ id: 'a', price: 700 }), makeFlight({ id: 'b', price: 500 })]
    const [summary] = summarizeMonth([makeDay({ flights })], DEFAULT_FILTERS, (flight) => flight.price * 10)
    expect(summary?.minPrice).toBe(5000)
  })

  it('ignores unpriced flights for the minimum and lists them apart', () => {
    const flights = [makeFlight({ id: 'a', price: 700 }), makeFlight({ id: 'b', price: 500 })]
    const [summary] = summarizeMonth([makeDay({ flights })], DEFAULT_FILTERS, (flight) =>
      flight.id === 'b' ? null : flight.price,
    )
    expect(summary?.state).toBe('ok')
    expect(summary?.minPrice).toBe(700)
    expect(summary?.flights.map((flight) => flight.id)).toEqual(['a'])
    expect(summary?.unpricedFlights.map((flight) => flight.id)).toEqual(['b'])
  })

  it('marks a day with only unpriced flights as none', () => {
    const flights = [makeFlight({ id: 'a' }), makeFlight({ id: 'b' })]
    const [summary] = summarizeMonth([makeDay({ flights })], DEFAULT_FILTERS, () => null)
    expect(summary?.state).toBe('none')
    expect(summary?.minPrice).toBeNull()
    expect(summary?.flights).toEqual([])
    expect(summary?.unpricedFlights).toHaveLength(2)
  })

  it('keeps unpriced flights out when they fail the stops filter', () => {
    const flights = [makeFlight({ stops: 1 })]
    const [summary] = summarizeMonth([makeDay({ flights })], { ...DEFAULT_FILTERS, stops: 'direct' }, () => null)
    expect(summary?.unpricedFlights).toEqual([])
  })
})

const summary = (date: string, minPrice: number | null, state: DaySummary['state'] = 'ok'): DaySummary => ({
  date,
  state,
  minPrice,
  flights: [],
  unpricedFlights: [],
})

describe('cheapestDay', () => {
  it('picks the lowest price and the earliest date on ties', () => {
    const result = cheapestDay([summary('2027-03-05', 500), summary('2027-03-02', 500), summary('2027-03-01', 600)])
    expect(result?.date).toBe('2027-03-02')
  })

  it('returns null when no day has a price', () => {
    expect(cheapestDay([summary('2027-03-01', null, 'past'), summary('2027-03-02', null, 'past')])).toBeNull()
  })
})

describe('oldestFetchedAt', () => {
  it('returns the oldest fetchedAt ignoring nulls', () => {
    const days = [
      makeDay({ fetchedAt: '2026-11-26T15:10:00Z' }),
      makeDay({ fetchedAt: '2026-11-26T09:00:00Z' }),
      makeDay({ fetchedAt: null }),
    ]
    expect(oldestFetchedAt(days)).toBe('2026-11-26T09:00:00Z')
  })

  it('returns null when none was fetched', () => {
    expect(oldestFetchedAt([makeDay({ fetchedAt: null })])).toBeNull()
  })
})
