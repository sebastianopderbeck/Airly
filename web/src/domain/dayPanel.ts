import type { BagCost } from './bagCost'
import type { BaggageStatus } from './baggagePolicy'
import type { DaySummary } from './monthPrices'

export type DayPanelKind = 'idle' | 'none' | 'error' | 'flights'

export interface BaggageBadge {
  tone: 'positive' | 'negative' | 'neutral'
  label: string
}

export const INITIAL_VISIBLE_FLIGHTS = 10

export const baggageBadge = (
  cost: BagCost,
  status: BaggageStatus,
  withBag: boolean,
  feeLabel: string | null,
): BaggageBadge => {
  if (cost.kind === 'included') return { tone: 'positive', label: 'Valija incluida · est.' }
  if (cost.kind === 'fee' && feeLabel !== null) {
    return withBag
      ? { tone: 'positive', label: `Incluye valija (+${feeLabel}) · est.` }
      : { tone: 'neutral', label: `Valija +${feeLabel} · est.` }
  }
  if (cost.kind === 'generic' && feeLabel !== null) {
    return withBag
      ? { tone: 'positive', label: `Incluye valija (~+${feeLabel}) · est. genérica` }
      : { tone: 'neutral', label: `Valija ~${feeLabel} · est. genérica` }
  }
  if (status === 'notIncluded') return { tone: 'negative', label: 'Sin valija · est.' }
  return { tone: 'neutral', label: 'Valija: sin dato · est.' }
}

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
