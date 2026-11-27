import { useCallback, useMemo, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { calendarDays, isNavigationKey, navigationTarget, tabStopDate } from '../../domain/calendarNavigation'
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

export const useCalendarKeyboard = ({
  cells,
  summaries,
  selectedDate,
  view,
  onSelect,
}: CalendarKeyboardParams): CalendarKeyboard => {
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const days = useMemo(() => calendarDays(cells, summaries), [cells, summaries])
  const tabStop = tabStopDate(days, selectedDate)

  const getTabIndex = useCallback((date: string): 0 | -1 => (date === tabStop ? 0 : -1), [tabStop])

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, date: string): void => {
      if (!isNavigationKey(event.key, view)) return
      event.preventDefault()
      const target = navigationTarget(days, view, event.key, date)
      if (target === null) return
      buttons.current.get(target)?.focus()
      onSelect(target)
    },
    [days, onSelect, view],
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
