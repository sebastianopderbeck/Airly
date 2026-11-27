import type { DaySummary } from './monthPrices'

export interface MonthStats {
  min: number
  average: number
  max: number
}

export const monthStats = (summaries: readonly DaySummary[]): MonthStats | null => {
  const prices = summaries.flatMap((summary) => (summary.minPrice === null ? [] : [summary.minPrice]))
  if (prices.length === 0) return null
  const total = prices.reduce((sum, price) => sum + price, 0)
  return { min: Math.min(...prices), average: Math.round(total / prices.length), max: Math.max(...prices) }
}
