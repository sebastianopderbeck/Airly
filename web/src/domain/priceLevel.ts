export type PriceLevel = 'low' | 'mid' | 'high'

export interface LevelThresholds {
  low: number
  mid: number
}

const MIN_BAR_PERCENT = 15
const BAR_RANGE_PERCENT = 85
const NO_PRICE_BAR_PERCENT = 4
const FULL_BAR_PERCENT = 100

export const levelThresholds = (prices: readonly number[]): LevelThresholds | null => {
  if (prices.length === 0) return null
  const sorted = [...prices].sort((a, b) => a - b)
  const count = sorted.length
  const low = sorted[Math.ceil(count / 3) - 1]
  const mid = sorted[Math.ceil((2 * count) / 3) - 1]
  if (low === undefined || mid === undefined) return null
  return { low, mid }
}

export const priceLevel = (price: number, thresholds: LevelThresholds): PriceLevel => {
  if (price <= thresholds.low) return 'low'
  if (price <= thresholds.mid) return 'mid'
  return 'high'
}

export const barHeightPercent = (price: number | null, min: number, max: number): number => {
  if (price === null) return NO_PRICE_BAR_PERCENT
  if (max === min) return FULL_BAR_PERCENT
  return MIN_BAR_PERCENT + (BAR_RANGE_PERCENT * (price - min)) / (max - min)
}
