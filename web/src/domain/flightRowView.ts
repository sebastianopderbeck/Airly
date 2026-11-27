import type { Flight } from '../api/types'
import { bagCost } from './bagCost'
import { BAG_FEES } from './bagFees'
import type { BagFee } from './bagFees'
import { estimateBaggage } from './baggageEstimate'
import { bagIndicator } from './bagIndicator'
import type { BagIndicatorView } from './bagIndicator'
import { BAGGAGE_POLICIES } from './baggagePolicy'
import type { BaggagePolicy } from './baggagePolicy'
import { convertUsd, formatPrice, priceIn } from './currency'
import type { Highlight } from './fairness'
import { displayPrice } from './flightPrice'
import type { PriceOptions } from './flightPrice'
import { airlinesLabel } from './flightText'
import { routeScope } from './routeScope'
import type { RouteScope } from './routeScope'

export interface FlightRowView {
  id: string
  highlights: Highlight[]
  price: string
  linkLabel: string
  bag: BagIndicatorView
}

const linkLabel = (flight: Flight, price: string): string =>
  `${airlinesLabel(flight)}, ${price}, abre Google Flights en otra pestaña`

const flightScope = (flight: Flight): RouteScope => routeScope(flight.departure.country, flight.arrival.country)

export const flightRowView = (
  flight: Flight,
  options: PriceOptions,
  highlights: Highlight[] = [],
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): FlightRowView => {
  const { currency, rates, withBag } = options
  const cost = bagCost(flight, policies, fees)
  const amount = displayPrice(flight, options, policies, fees) ?? priceIn(flight, currency, rates)
  const price = formatPrice(amount, currency)
  const feeLabel =
    cost.kind === 'fee' || cost.kind === 'generic'
      ? formatPrice(convertUsd(cost.usd, flight, currency, rates), currency)
      : null
  return {
    id: flight.id,
    highlights,
    price,
    linkLabel: linkLabel(flight, price),
    bag: bagIndicator(cost, estimateBaggage(flight, policies), withBag, feeLabel, flightScope(flight)),
  }
}

export const unpricedRowView = (
  flight: Flight,
  { currency, rates, withBag }: PriceOptions,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
): FlightRowView => {
  const price = formatPrice(priceIn(flight, currency, rates), currency)
  return {
    id: flight.id,
    highlights: [],
    price,
    linkLabel: linkLabel(flight, price),
    bag: bagIndicator({ kind: 'unknown' }, estimateBaggage(flight, policies), withBag, null, flightScope(flight)),
  }
}
