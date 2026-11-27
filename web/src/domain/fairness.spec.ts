import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import { cheapestFlight, fairestFlight, fastestFlight, monthFairestDate, orderDayFlights } from './fairness'
import type { DaySummary } from './monthPrices'

const flight = (id: string, price: number, durationMinutes: number): Flight => makeFlight({ id, price, durationMinutes })

const A = flight('A', 619, 1015)
const B = flight('B', 664, 715)
const C = flight('C', 1085, 675)
const p = (f: Flight): number | null => f.price

const summariesOf = (byDate: Record<string, Flight[]>): DaySummary[] =>
  Object.entries(byDate).map(([date, flights]) => ({ date, state: 'ok', minPrice: null, flights, unpricedFlights: [] }))

describe('fairness', () => {
  it('picks the fairest, cheapest and fastest flights', () => {
    expect(fairestFlight([A, B, C], p)?.id).toBe(B.id)
    expect(cheapestFlight([A, B, C], p)?.id).toBe(A.id)
    expect(fastestFlight([A, B, C], p)?.id).toBe(C.id)
  })

  it('returns null without priced flights', () => {
    expect(fairestFlight([], p)).toBeNull()
    expect(cheapestFlight([A], () => null)).toBeNull()
    expect(fastestFlight([A], () => null)).toBeNull()
  })

  it('lets price decide when every duration is equal, without NaN', () => {
    const sameDurationAsA = flight('S', 700, 1015)
    expect(fairestFlight([sameDurationAsA, A], p)?.id).toBe(A.id)
  })

  it('lets duration decide when every price is equal', () => {
    const slower = flight('S', 619, 1200)
    expect(fairestFlight([slower, A], p)?.id).toBe(A.id)
  })

  it('breaks sum ties by price, then duration', () => {
    const cheap = flight('X', 100, 200)
    const fast = flight('Y', 200, 100)
    expect(fairestFlight([fast, cheap], p)?.id).toBe('X')
  })

  it('breaks exact score ties by the cheaper flight', () => {
    const flights = [flight('a', 415, 627), flight('b', 450, 601), flight('c', 405, 637), flight('d', 449, 646)]
    expect(fairestFlight(flights, p)?.price).toBe(405)
  })

  it('breaks cheapest ties by the faster flight and fastest ties by the cheaper one', () => {
    const slowCheap = flight('slow', 500, 900)
    const fastCheap = flight('fast', 500, 600)
    expect(cheapestFlight([slowCheap, fastCheap], p)?.id).toBe('fast')
    const pricey = flight('pricey', 800, 400)
    const cheaper = flight('cheaper', 700, 400)
    expect(fastestFlight([pricey, cheaper], p)?.id).toBe('cheaper')
  })

  it('ignores unpriced flights', () => {
    const unpriced = flight('U', 1, 1)
    const priceOf = (f: Flight): number | null => (f === unpriced ? null : f.price)
    expect(fairestFlight([A, unpriced], priceOf)?.id).toBe(A.id)
    expect(orderDayFlights([unpriced, A], priceOf).map((r) => r.flight.id)).toEqual(['A'])
  })

  it('orders fair, cheap and fast first with their highlights', () => {
    expect(orderDayFlights([C, A, B], p).map((r) => [r.flight.id, r.highlights])).toEqual([
      ['B', ['fair']],
      ['A', ['cheap']],
      ['C', ['fast']],
    ])
  })

  it('merges highlights of a single flight', () => {
    expect(orderDayFlights([A], p)).toEqual([{ flight: A, highlights: ['fair', 'cheap', 'fast'] }])
  })

  it('sorts the rest by price after the highlighted ones', () => {
    const D = flight('D', 2000, 900)
    const E = flight('E', 1500, 900)
    const ids = orderDayFlights([D, A, E, B, C], p).map((r) => r.flight.id)
    expect(ids.slice(3)).toEqual(['E', 'D'])
    expect(orderDayFlights([A, B, C, D], p).at(-1)?.flight.id).toBe('D')
  })

  it('does not mutate the input', () => {
    const input = [C, A, B]
    orderDayFlights(input, p)
    expect(input).toEqual([C, A, B])
  })

  it('finds the day with the fairest flight of the month', () => {
    expect(monthFairestDate(summariesOf({ '2026-12-01': [A], '2026-12-02': [B], '2026-12-03': [C] }), p)).toBe('2026-12-02')
    expect(monthFairestDate(summariesOf({ '2026-12-01': [A, C], '2026-12-02': [B] }), p)).toBe('2026-12-02')
  })

  it('keeps the month mark on the fairest flight of that day', () => {
    const P = flight('P', 500, 600)
    const Q = flight('Q', 520, 300)
    const R = flight('R', 1000, 250)
    const S = flight('S', 400, 1200)
    const summaries = summariesOf({ '2026-12-01': [P, Q], '2026-12-02': [R, S] })
    expect(monthFairestDate(summaries, p)).toBe('2026-12-01')
    expect(fairestFlight([P, Q], p)?.id).toBe('P')
  })

  it('pins the month mark to the fairest flight of each day, not to any flight', () => {
    const P = flight('P', 500, 600)
    const Q = flight('Q', 520, 300)
    const T = flight('T', 480, 500)
    const R = flight('R', 1000, 250)
    const S = flight('S', 400, 1200)
    const summaries = summariesOf({ '2026-12-01': [P, Q], '2026-12-02': [T], '2026-12-03': [R, S] })
    expect(fairestFlight([P, Q], p)?.id).toBe('P')
    expect(fairestFlight([R, S], p)?.id).toBe('S')
    expect(monthFairestDate(summaries, p)).toBe('2026-12-02')
  })

  it('prefers the earliest date on a full tie', () => {
    const twin = flight('T', A.price, A.durationMinutes)
    expect(monthFairestDate(summariesOf({ '2026-12-05': [twin], '2026-12-02': [A] }), p)).toBe('2026-12-02')
  })

  it('only considers days in ok state', () => {
    const summaries: DaySummary[] = [
      { date: '2026-12-01', state: 'error', minPrice: null, flights: [B], unpricedFlights: [] },
      { date: '2026-12-02', state: 'ok', minPrice: 619, flights: [A], unpricedFlights: [] },
    ]
    expect(monthFairestDate(summaries, p)).toBe('2026-12-02')
  })

  it('returns null when the month has no priced flights', () => {
    expect(monthFairestDate([], p)).toBeNull()
    expect(monthFairestDate(summariesOf({ '2026-12-01': [A] }), () => null)).toBeNull()
  })
})
