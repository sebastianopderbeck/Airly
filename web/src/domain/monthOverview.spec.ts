import type { Flight } from '../api/types'
import { makeDay, makeFlight } from '../test/fixtures'
import { DEFAULT_FILTERS } from './flightFilters'
import type { DaySummary } from './monthPrices'
import { isMonthOver, monthOverview, selectedDate, summaryOn } from './monthOverview'

const byUsd = (flight: Flight): number | null => flight.price

const days = [
  makeDay({ date: '2027-03-04', status: 'past', fetchedAt: null, flights: [] }),
  makeDay({ date: '2027-03-05', flights: [makeFlight({ id: 'a', price: 700 })] }),
  makeDay({ date: '2027-03-06', flights: [makeFlight({ id: 'b', price: 520 })] }),
  makeDay({ date: '2027-03-07', status: 'empty', flights: [] }),
  makeDay({ date: '2027-03-08', flights: [makeFlight({ id: 'c', price: 610 })] }),
]

const summary = (date: string, state: DaySummary['state']): DaySummary => ({
  date,
  state,
  minPrice: null,
  flights: [],
  unpricedFlights: [],
})

describe('monthOverview', () => {
  it('ignores days whose flights are all unpriced', () => {
    const overview = monthOverview(days, DEFAULT_FILTERS, (flight) => (flight.id === 'b' ? null : flight.price))
    expect(overview.summaries.map((item) => item.minPrice)).toEqual([null, 700, null, null, 610])
    expect(overview.summaries[2]?.state).toBe('none')
    expect(overview.cheapest?.date).toBe('2027-03-08')
    expect(overview.range).toEqual({ min: 610, max: 700 })
    expect(overview.thresholds).toEqual({ low: 610, mid: 700 })
  })

  it('finds the fairest day with the given price', () => {
    const fair = [
      makeDay({ date: '2027-03-05', flights: [makeFlight({ id: 'a', price: 500, durationMinutes: 1500 })] }),
      makeDay({ date: '2027-03-06', flights: [makeFlight({ id: 'b', price: 520, durationMinutes: 1200 })] }),
      makeDay({ date: '2027-03-08', flights: [makeFlight({ id: 'c', price: 700, durationMinutes: 900 })] }),
    ]
    expect(monthOverview(fair, DEFAULT_FILTERS, byUsd).fairestDate).toBe('2027-03-06')
  })

  it('has no fairest day when nothing has a price', () => {
    expect(monthOverview(days, DEFAULT_FILTERS, () => null).fairestDate).toBeNull()
  })

  it('summarizes the days and finds the cheapest one', () => {
    const overview = monthOverview(days, DEFAULT_FILTERS, byUsd)
    expect(overview.summaries.map((day) => day.state)).toEqual(['past', 'ok', 'ok', 'none', 'ok'])
    expect(overview.cheapest?.date).toBe('2027-03-06')
  })

  it('computes thresholds and range over the priced days only', () => {
    const overview = monthOverview(days, DEFAULT_FILTERS, byUsd)
    expect(overview.thresholds).toEqual({ low: 520, mid: 610 })
    expect(overview.range).toEqual({ min: 520, max: 700 })
  })

  it('prices every day with the given conversion', () => {
    const overview = monthOverview(days, DEFAULT_FILTERS, (flight) => flight.price * 10)
    expect(overview.range).toEqual({ min: 5200, max: 7000 })
    expect(overview.thresholds).toEqual({ low: 5200, mid: 6100 })
  })

  it('has no thresholds, range or cheapest day without prices', () => {
    const overview = monthOverview([], DEFAULT_FILTERS, byUsd)
    expect(overview).toEqual({ summaries: [], thresholds: null, cheapest: null, fairestDate: null, range: null })
  })
})

describe('selectedDate', () => {
  const cheapest = summary('2027-03-06', 'ok')

  it('prefers the requested day', () => {
    expect(selectedDate('2027-03-09', cheapest)).toBe('2027-03-09')
  })

  it('falls back to the cheapest day', () => {
    expect(selectedDate(null, cheapest)).toBe('2027-03-06')
  })

  it('is null without a request nor a cheapest day', () => {
    expect(selectedDate(null, null)).toBeNull()
  })
})

describe('summaryOn', () => {
  const summaries = [summary('2027-03-05', 'ok'), summary('2027-03-06', 'none')]

  it('finds the summary of a date', () => {
    expect(summaryOn(summaries, '2027-03-06')).toBe(summaries[1])
  })

  it('returns null for a missing date or no date', () => {
    expect(summaryOn(summaries, '2027-03-07')).toBeNull()
    expect(summaryOn(summaries, null)).toBeNull()
  })
})

describe('isMonthOver', () => {
  it('is true when every day is already past', () => {
    expect(isMonthOver([summary('2026-11-29', 'past'), summary('2026-11-30', 'past')])).toBe(true)
  })

  it('is false while some day can still be consulted', () => {
    expect(isMonthOver([summary('2026-11-29', 'past'), summary('2026-11-30', 'error')])).toBe(false)
    expect(isMonthOver([summary('2026-11-29', 'past'), summary('2026-11-30', 'none')])).toBe(false)
  })

  it('is false before the month has data', () => {
    expect(isMonthOver([])).toBe(false)
  })
})
