import type { DayResult, Flight } from '../api/types'
import type { PriceRange } from './dayView'
import { monthFairestDate } from './fairness'
import type { FlightFilters } from './flightFilters'
import { cheapestDay, summarizeMonth } from './monthPrices'
import type { DaySummary } from './monthPrices'
import { levelThresholds } from './priceLevel'
import type { LevelThresholds } from './priceLevel'

export interface MonthOverview {
  summaries: DaySummary[]
  thresholds: LevelThresholds | null
  cheapest: DaySummary | null
  fairestDate: string | null
  range: PriceRange | null
}

const pricesOf = (summaries: readonly DaySummary[]): number[] =>
  summaries.flatMap((summary) => (summary.minPrice === null ? [] : [summary.minPrice]))

const rangeOf = (prices: readonly number[]): PriceRange | null =>
  prices.length === 0 ? null : { min: Math.min(...prices), max: Math.max(...prices) }

export const monthOverview = (
  days: readonly DayResult[],
  filters: FlightFilters,
  toPrice: (flight: Flight) => number | null,
): MonthOverview => {
  const summaries = summarizeMonth(days, filters, toPrice)
  const prices = pricesOf(summaries)
  return {
    summaries,
    thresholds: levelThresholds(prices),
    cheapest: cheapestDay(summaries),
    fairestDate: monthFairestDate(summaries, toPrice),
    range: rangeOf(prices),
  }
}

export const selectedDate = (requested: string | null, cheapest: DaySummary | null): string | null =>
  requested ?? cheapest?.date ?? null

export const summaryOn = (summaries: readonly DaySummary[], date: string | null): DaySummary | null =>
  summaries.find((summary) => summary.date === date) ?? null

export const isMonthOver = (summaries: readonly DaySummary[]): boolean =>
  summaries.length > 0 && summaries.every((summary) => summary.state === 'past')
