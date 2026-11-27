import { barTooltip, chartFlagLabel } from './chartText'
import { formatPrice } from './currency'
import type { CurrencyCode } from './currency'
import { dayAriaLabel, formatDayTitle } from './flightText'
import type { DayState, DaySummary } from './monthPrices'
import type { GridCell } from './monthRange'
import { barHeightPercent, priceLevel } from './priceLevel'
import type { LevelThresholds, PriceLevel } from './priceLevel'

export interface PriceRange {
  min: number
  max: number
}

export interface DayView {
  date: string
  dayNumber: number
  column: number
  row: number
  state: DayState
  level: PriceLevel | null
  price: number | null
  isCheapest: boolean
  isFairest: boolean
  label: string
  barHeightPercent: number
  flagLabel: string | null
  tooltip: string | null
}

export interface DayViewInput {
  summaries: readonly DaySummary[]
  thresholds: LevelThresholds | null
  range: PriceRange | null
  cheapestDate: string | null
  fairestDate: string | null
  currency: CurrencyCode
  isLoading: boolean
}

const LOADING_BAR_PERCENT = 100

const missingSummary = (date: string): DaySummary => ({ date, state: 'none', minPrice: null, flights: [], unpricedFlights: [] })

const levelOf = (price: number | null, thresholds: LevelThresholds | null): PriceLevel | null =>
  price === null || thresholds === null ? null : priceLevel(price, thresholds)

const barHeight = (price: number | null, range: PriceRange | null): number =>
  range === null ? barHeightPercent(null, 0, 0) : barHeightPercent(price, range.min, range.max)

const dayLabel = (summary: DaySummary, isCheapest: boolean, isFairest: boolean, input: DayViewInput): string => {
  if (input.isLoading) return formatDayTitle(summary.date)
  const priceText = summary.minPrice === null ? null : formatPrice(summary.minPrice, input.currency)
  return dayAriaLabel(summary.date, priceText, isCheapest, summary.state, isFairest)
}

const toDayView = (
  cell: GridCell,
  index: number,
  summaryByDate: ReadonlyMap<string, DaySummary>,
  input: DayViewInput,
): DayView => {
  const summary = summaryByDate.get(cell.date) ?? missingSummary(cell.date)
  const isCheapest = cell.date === input.cheapestDate
  const isFairest = cell.date === input.fairestDate
  return {
    date: cell.date,
    dayNumber: index + 1,
    column: cell.column,
    row: cell.row,
    state: summary.state,
    level: levelOf(summary.minPrice, input.thresholds),
    price: summary.minPrice,
    isCheapest,
    isFairest,
    label: dayLabel(summary, isCheapest, isFairest, input),
    flagLabel: input.isLoading || summary.minPrice === null ? null : chartFlagLabel(summary.minPrice, input.currency, isCheapest),
    tooltip: input.isLoading || summary.minPrice === null ? null : barTooltip(cell.date, summary.minPrice, input.currency),
    barHeightPercent: input.isLoading ? LOADING_BAR_PERCENT : barHeight(summary.minPrice, input.range),
  }
}

export const buildDayViews = (cells: readonly GridCell[], input: DayViewInput): DayView[] => {
  const summaryByDate = new Map(input.summaries.map((summary) => [summary.date, summary]))
  return cells.map((cell, index) => toDayView(cell, index, summaryByDate, input))
}
