import type { CurrencyCode } from './currency'
import type { PriceRange } from './dayView'
import { barHeightPercent } from './priceLevel'

export interface ChartTick {
  value: number
  percent: number
}

const THOUSAND = 1_000
const MILLION = 1_000_000

const compactFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

const toTick = (value: number, { min, max }: PriceRange): ChartTick => ({
  value,
  percent: barHeightPercent(value, min, max),
})

export const chartTicks = (range: PriceRange): ChartTick[] => {
  if (range.min === range.max) return [toTick(range.min, range)]
  const middle = Math.round((range.min + range.max) / 2)
  return [range.min, middle, range.max].map((value) => toTick(value, range))
}

export const compactAxisLabel = (value: number, _currency: CurrencyCode): string => {
  if (value >= MILLION) return `${compactFormat.format(value / MILLION)}M`
  if (value >= THOUSAND) return `${compactFormat.format(value / THOUSAND)}k`
  return compactFormat.format(value)
}
