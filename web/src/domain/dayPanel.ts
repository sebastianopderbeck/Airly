import type { BaggageStatus } from './baggagePolicy'
import type { DaySummary } from './monthPrices'

export type DayPanelKind = 'idle' | 'none' | 'error' | 'flights'

export interface BaggageBadge {
  tone: 'positive' | 'negative' | 'neutral'
  label: string
}

export const INITIAL_VISIBLE_FLIGHTS = 10

const BAGGAGE_BADGES: Record<BaggageStatus, BaggageBadge> = {
  included: { tone: 'positive', label: 'Valija incluida · est.' },
  notIncluded: { tone: 'negative', label: 'Sin valija · est.' },
  unknown: { tone: 'neutral', label: 'Valija: sin dato · est.' },
}

export const baggageBadge = (status: BaggageStatus): BaggageBadge => BAGGAGE_BADGES[status]

export const visibleFlights = <T>(flights: readonly T[], isExpanded: boolean): T[] =>
  isExpanded ? [...flights] : flights.slice(0, INITIAL_VISIBLE_FLIGHTS)

export const hiddenFlightCount = (total: number, isExpanded: boolean): number =>
  isExpanded ? 0 : Math.max(0, total - INITIAL_VISIBLE_FLIGHTS)

export const optionsCount = (count: number): string => `${count} ${count === 1 ? 'opción' : 'opciones'}`

export const optionsSubtitle = (count: number): string => `${optionsCount(count)} · más barato primero`

export const dayPanelKind = (summary: DaySummary | null): DayPanelKind => {
  if (summary === null || summary.state === 'past') return 'idle'
  if (summary.state === 'ok') return 'flights'
  return summary.state
}
