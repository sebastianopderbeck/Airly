import type { DaySummary } from './monthPrices'
import type { GridCell } from './monthRange'
import type { ViewMode } from './searchState'

export interface CalendarDays {
  dates: readonly string[]
  selectable: readonly string[]
}

const DAYS_PER_WEEK = 7

const EDGE_KEYS: ReadonlySet<string> = new Set(['Home', 'End'])

const ARROW_STEPS: Record<ViewMode, ReadonlyMap<string, number>> = {
  calendar: new Map([
    ['ArrowRight', 1],
    ['ArrowLeft', -1],
    ['ArrowDown', DAYS_PER_WEEK],
    ['ArrowUp', -DAYS_PER_WEEK],
  ]),
  chart: new Map([
    ['ArrowRight', 1],
    ['ArrowDown', 1],
    ['ArrowLeft', -1],
    ['ArrowUp', -1],
  ]),
}

export const calendarDays = (cells: readonly GridCell[], summaries: readonly DaySummary[]): CalendarDays => {
  const pastDates = new Set(summaries.filter((summary) => summary.state === 'past').map((summary) => summary.date))
  const dates = cells.map((cell) => cell.date)
  return { dates, selectable: dates.filter((date) => !pastDates.has(date)) }
}

export const tabStopDate = (days: CalendarDays, selectedDate: string | null): string | null =>
  selectedDate !== null && days.selectable.includes(selectedDate) ? selectedDate : (days.selectable[0] ?? null)

export const isNavigationKey = (key: string, view: ViewMode): boolean =>
  EDGE_KEYS.has(key) || ARROW_STEPS[view].has(key)

const stepFrom = (days: CalendarDays, index: number, step: number): string | null => {
  const candidate = days.dates[index + step]
  if (candidate === undefined) return null
  return days.selectable.includes(candidate) ? candidate : stepFrom(days, index + step, step)
}

const targetFor = (days: CalendarDays, view: ViewMode, key: string, from: string): string | null => {
  if (key === 'Home') return days.selectable[0] ?? null
  if (key === 'End') return days.selectable.at(-1) ?? null
  const step = ARROW_STEPS[view].get(key)
  if (step === undefined) return null
  return stepFrom(days, days.dates.indexOf(from), step)
}

export const navigationTarget = (days: CalendarDays, view: ViewMode, key: string, from: string): string | null => {
  const target = targetFor(days, view, key, from)
  return target === from ? null : target
}
