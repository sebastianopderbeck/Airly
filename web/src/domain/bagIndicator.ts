import type { BagCost } from './bagCost'
import type { BaggageStatus } from './baggagePolicy'
import type { RouteScope } from './routeScope'

export type BagIndicatorKind = 'included' | 'fee' | 'generic' | 'notIncluded' | 'unknown'

export interface BagIndicatorView {
  kind: BagIndicatorKind
  title: string
  detail: string
}

export type BagIconTone = 'positive' | 'warning' | 'negative' | 'neutral'

export type BagIconMark = 'check' | 'plus' | 'slash' | 'question'

export interface BagIconStyle {
  tone: BagIconTone
  mark: BagIconMark
  isDashed: boolean
}

export interface BagLegendEntry {
  kind: BagIndicatorKind
  label: string
}

const INCLUDED: BagIndicatorView = {
  kind: 'included',
  title: 'Valija incluida',
  detail: 'Según la tarifa de la aerolínea · est.',
}

const NOT_INCLUDED: BagIndicatorView = {
  kind: 'notIncluded',
  title: 'Sin valija incluida',
  detail: 'Costo de la valija sin dato · est.',
}

const UNKNOWN: BagIndicatorView = {
  kind: 'unknown',
  title: 'Valija: sin dato',
  detail: 'No tenemos datos de esta aerolínea',
}

const FEE_DETAIL = 'Tarifa publicada por la aerolínea · est.'

const MINIMUM_FEE_DETAIL = 'Tarifa mínima publicada por la aerolínea · est.'

const MINIMUM_PREFIX = 'desde '

const GENERIC_DETAIL_PREFIX = 'Estimado genérico para vuelos'

const SCOPE_FLIGHTS: Record<RouteScope, string> = {
  domestic: 'nacionales',
  regional: 'regionales',
  intercontinental: 'intercontinentales',
}

const ICON_STYLES: Record<BagIndicatorKind, BagIconStyle> = {
  included: { tone: 'positive', mark: 'check', isDashed: false },
  fee: { tone: 'warning', mark: 'plus', isDashed: false },
  generic: { tone: 'warning', mark: 'plus', isDashed: true },
  notIncluded: { tone: 'negative', mark: 'slash', isDashed: false },
  unknown: { tone: 'neutral', mark: 'question', isDashed: false },
}

export const BAG_LEGEND: readonly BagLegendEntry[] = [
  { kind: 'included', label: 'incluida' },
  { kind: 'fee', label: 'se suma' },
  { kind: 'generic', label: 'estimado genérico' },
  { kind: 'notIncluded', label: 'no incluida' },
  { kind: 'unknown', label: 'sin dato' },
]

const bagTitle = (amount: string, withBag: boolean): string =>
  withBag ? `Incluye valija ${amount}` : `Valija ${amount}`

export const bagIndicator = (
  cost: BagCost,
  status: BaggageStatus,
  withBag: boolean,
  feeLabel: string | null,
  scope: RouteScope,
): BagIndicatorView => {
  if (cost.kind === 'included') return INCLUDED
  if (cost.kind === 'fee' && feeLabel !== null) {
    const floor = cost.isMinimum ? MINIMUM_PREFIX : ''
    return {
      kind: 'fee',
      title: bagTitle(`${floor}+${feeLabel}`, withBag),
      detail: cost.isMinimum ? MINIMUM_FEE_DETAIL : FEE_DETAIL,
    }
  }
  if (cost.kind === 'generic' && feeLabel !== null) {
    return {
      kind: 'generic',
      title: bagTitle(`~+${feeLabel}`, withBag),
      detail: `${GENERIC_DETAIL_PREFIX} ${SCOPE_FLIGHTS[scope]}`,
    }
  }
  return status === 'notIncluded' ? NOT_INCLUDED : UNKNOWN
}

export const bagIndicatorLabel = ({ title, detail }: BagIndicatorView): string => `${title}. ${detail}`

export const bagIconStyle = (kind: BagIndicatorKind): BagIconStyle => ICON_STYLES[kind]
