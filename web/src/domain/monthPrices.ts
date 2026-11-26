import type { DayResult, Flight } from '../api/types'
import { matchesFilters } from './flightFilters'
import type { FlightFilters } from './flightFilters'

export type DayState = 'ok' | 'none' | 'error' | 'past'

export interface DaySummary {
  date: string
  state: DayState
  minPrice: number | null
  flights: Flight[]
}

const emptySummary = (date: string, state: DayState): DaySummary => ({ date, state, minPrice: null, flights: [] })

const summarizeDay = (day: DayResult, filters: FlightFilters, toPrice: (flight: Flight) => number): DaySummary => {
  if (day.status === 'error') return emptySummary(day.date, 'error')
  if (day.status === 'past') return emptySummary(day.date, 'past')
  const flights = day.flights
    .filter((flight) => matchesFilters(flight, filters))
    .sort((a, b) => toPrice(a) - toPrice(b))
  const [cheapest] = flights
  if (cheapest === undefined) return emptySummary(day.date, 'none')
  return { date: day.date, state: 'ok', minPrice: toPrice(cheapest), flights }
}

export const summarizeMonth = (
  days: readonly DayResult[],
  filters: FlightFilters,
  toPrice: (flight: Flight) => number,
): DaySummary[] => days.map((day) => summarizeDay(day, filters, toPrice))

export const cheapestDay = (summaries: readonly DaySummary[]): DaySummary | null =>
  summaries.reduce<DaySummary | null>((best, current) => {
    if (current.minPrice === null) return best
    if (best === null || best.minPrice === null) return current
    if (current.minPrice < best.minPrice) return current
    if (current.minPrice === best.minPrice && current.date < best.date) return current
    return best
  }, null)

export const oldestFetchedAt = (days: readonly DayResult[]): string | null =>
  days.reduce<string | null>((oldest, day) => {
    if (day.fetchedAt === null) return oldest
    if (oldest === null || Date.parse(day.fetchedAt) < Date.parse(oldest)) return day.fetchedAt
    return oldest
  }, null)
