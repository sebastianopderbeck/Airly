import type { PriceRange } from './dayView'
import { barHeightPercent } from './priceLevel'

export interface ChartTick {
  value: number
  percent: number
  label: string
}

const THOUSAND = 1_000
const MILLION = 1_000_000

const scaledFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
const wholeFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

export const compactAxisLabel = (value: number): string => {
  if (value >= MILLION) return `${scaledFormat.format(value / MILLION)}M`
  if (value >= THOUSAND) return `${scaledFormat.format(value / THOUSAND)}k`
  return wholeFormat.format(value)
}

const toTick = (value: number, { min, max }: PriceRange): ChartTick => ({
  value,
  percent: barHeightPercent(value, min, max),
  label: compactAxisLabel(value),
})

const isFirstWithLabel = (tick: ChartTick, index: number, ticks: readonly ChartTick[]): boolean =>
  ticks.findIndex(({ label }) => label === tick.label) === index

export const chartTicks = (range: PriceRange): ChartTick[] => {
  const middle = Math.round((range.min + range.max) / 2)
  const values = range.min === range.max ? [range.min] : [range.min, middle, range.max]
  return values.map((value) => toTick(value, range)).filter(isFirstWithLabel)
}
