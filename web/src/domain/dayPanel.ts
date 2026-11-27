import type { Highlight } from './fairness'
import type { DaySummary } from './monthPrices'

export type DayPanelKind = 'idle' | 'none' | 'error' | 'flights'

export const INITIAL_VISIBLE_FLIGHTS = 10

export const visibleFlights = <T>(flights: readonly T[], isExpanded: boolean): T[] =>
  isExpanded ? [...flights] : flights.slice(0, INITIAL_VISIBLE_FLIGHTS)

export const hiddenFlightCount = (total: number, isExpanded: boolean): number =>
  isExpanded ? 0 : Math.max(0, total - INITIAL_VISIBLE_FLIGHTS)

export const HIGHLIGHT_CHIPS: Record<Highlight, string> = {
  fair: '⚖ Más justo',
  cheap: '★ Más barato',
  fast: '⚡ Más rápido',
}

export const optionsCount = (count: number): string => `${count} ${count === 1 ? 'opción' : 'opciones'}`

export const optionsSubtitle = (count: number): string => `${optionsCount(count)} · más justo, más barato y más rápido primero`

export const dayPanelKind = (summary: DaySummary | null): DayPanelKind => {
  if (summary === null || summary.state === 'past') return 'idle'
  if (summary.state === 'ok') return 'flights'
  return summary.state
}
