import { useCallback, useMemo, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { DaySummary } from '../../domain/monthPrices'
import type { GridCell } from '../../domain/monthRange'
import type { ViewMode } from '../../domain/searchState'

interface CalendarKeyboardParams {
  cells: GridCell[]
  summaries: DaySummary[]
  selectedDate: string | null
  view: ViewMode
  onSelect: (date: string) => void
}

export interface CalendarKeyboard {
  getTabIndex: (date: string) => 0 | -1
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, date: string) => void
  registerRef: (date: string) => (el: HTMLButtonElement | null) => void
}

const DAYS_PER_WEEK = 7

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

const EDGE_KEYS: ReadonlySet<string> = new Set(['Home', 'End'])

const isNavigationKey = (key: string, view: ViewMode): boolean => EDGE_KEYS.has(key) || ARROW_STEPS[view].has(key)

const stepFrom = (
  dates: readonly string[],
  isSelectable: (date: string) => boolean,
  index: number,
  step: number,
): string | null => {
  const candidate = dates[index + step]
  if (candidate === undefined) return null
  return isSelectable(candidate) ? candidate : stepFrom(dates, isSelectable, index + step, step)
}

export const useCalendarKeyboard = ({
  cells,
  summaries,
  selectedDate,
  view,
  onSelect,
}: CalendarKeyboardParams): CalendarKeyboard => {
  const buttons = useRef(new Map<string, HTMLButtonElement>())

  const dates = useMemo(() => cells.map((cell) => cell.date), [cells])

  const isSelectable = useMemo(() => {
    const pastDates = new Set(summaries.filter((summary) => summary.state === 'past').map((summary) => summary.date))
    return (date: string): boolean => !pastDates.has(date)
  }, [summaries])

  const selectableDates = useMemo(() => dates.filter(isSelectable), [dates, isSelectable])

  const tabStop =
    selectedDate !== null && selectableDates.includes(selectedDate) ? selectedDate : (selectableDates[0] ?? null)

  const getTabIndex = useCallback((date: string): 0 | -1 => (date === tabStop ? 0 : -1), [tabStop])

  const targetFor = useCallback(
    (key: string, date: string): string | null => {
      if (key === 'Home') return selectableDates[0] ?? null
      if (key === 'End') return selectableDates.at(-1) ?? null
      const step = ARROW_STEPS[view].get(key)
      if (step === undefined) return null
      return stepFrom(dates, isSelectable, dates.indexOf(date), step)
    },
    [dates, isSelectable, selectableDates, view],
  )

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, date: string): void => {
      if (!isNavigationKey(event.key, view)) return
      event.preventDefault()
      const target = targetFor(event.key, date)
      if (target === null || target === date) return
      buttons.current.get(target)?.focus()
      onSelect(target)
    },
    [onSelect, targetFor, view],
  )

  const registerRef = useCallback(
    (date: string) =>
      (el: HTMLButtonElement | null): void => {
        if (el === null) {
          buttons.current.delete(date)
          return
        }
        buttons.current.set(date, el)
      },
    [],
  )

  return { getTabIndex, onKeyDown, registerRef }
}
