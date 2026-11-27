import { renderHook } from '@testing-library/react'
import type { Flight } from '../../api/types'
import { DEFAULT_FILTERS } from '../../domain/flightFilters'
import { makeDay, makeFlight, makeMonth } from '../../test/fixtures'
import useMonthSummary from './useMonthSummary'

const RATES = { tarjeta: 1550, oficial: 1190 }

const domestic = (id: string, price: number): Flight =>
  makeFlight({ id, price, arrival: { airport: 'COR', country: 'AR', at: '2027-03-05T08:00:00' } })

const international = (id: string, price: number): Flight => makeFlight({ id, price })

const data = makeMonth({
  days: [
    makeDay({ date: '2027-03-05', flights: [domestic('domestic', 300)] }),
    makeDay({ date: '2027-03-06', flights: [international('cheap', 250)] }),
    makeDay({ date: '2027-03-07', flights: [international('dear', 280)] }),
  ],
})

describe('useMonthSummary', () => {
  it('ranks days by their dollar price in USD', () => {
    const { result } = renderHook(() =>
      useMonthSummary({ data, filters: DEFAULT_FILTERS, currency: 'USD', rates: RATES }),
    )
    expect(result.current.thresholds).toEqual({ low: 250, mid: 280 })
    expect(result.current.cheapest?.date).toBe('2027-03-06')
    expect(result.current.range).toEqual({ min: 250, max: 300 })
  })

  it('computes thresholds over the converted prices in ARS', () => {
    const { result } = renderHook(() =>
      useMonthSummary({ data, filters: DEFAULT_FILTERS, currency: 'ARS', rates: RATES }),
    )
    expect(result.current.thresholds).toEqual({ low: 357000, mid: 387500 })
    expect(result.current.cheapest?.date).toBe('2027-03-05')
    expect(result.current.range).toEqual({ min: 357000, max: 434000 })
  })

  it('prices each flight with the rate of its route', () => {
    const { result } = renderHook(() =>
      useMonthSummary({ data, filters: DEFAULT_FILTERS, currency: 'ARS', rates: RATES }),
    )
    expect(result.current.summaries.map((summary) => summary.minPrice)).toEqual([357000, 387500, 434000])
  })

  it('exposes only the month overview', () => {
    const { result } = renderHook(() =>
      useMonthSummary({ data, filters: DEFAULT_FILTERS, currency: 'USD', rates: RATES }),
    )
    expect(Object.keys(result.current)).not.toContain('toPrice')
  })

  it('is empty without data', () => {
    const { result } = renderHook(() =>
      useMonthSummary({ data: undefined, filters: DEFAULT_FILTERS, currency: 'USD', rates: null }),
    )
    expect(result.current.summaries).toEqual([])
    expect(result.current.thresholds).toBeNull()
    expect(result.current.cheapest).toBeNull()
    expect(result.current.range).toBeNull()
  })

  it('keeps the same summary while its inputs do not change', () => {
    const { result, rerender } = renderHook(() =>
      useMonthSummary({ data, filters: { ...DEFAULT_FILTERS }, currency: 'USD', rates: RATES }),
    )
    const first = result.current
    rerender()
    expect(result.current).toBe(first)
  })
})
