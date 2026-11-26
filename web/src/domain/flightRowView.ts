import type { Flight } from '../api/types'
import { bagCost } from './bagCost'
import { BAG_FEES } from './bagFees'
import type { BagFee } from './bagFees'
import { estimateBaggage } from './baggageEstimate'
import { BAGGAGE_POLICIES } from './baggagePolicy'
import type { BaggagePolicy } from './baggagePolicy'
import { convertUsd, formatPrice, priceIn } from './currency'
import { baggageBadge } from './dayPanel'
import type { BaggageBadge } from './dayPanel'
import { displayPrice } from './flightPrice'
import type { PriceOptions } from './flightPrice'

export interface FlightRowView {
  id: string
  price: string
  badge: BaggageBadge
}

export const flightRowView = (
  flight: Flight,
  options: PriceOptions,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): FlightRowView => {
  const { currency, rates, withBag } = options
  const cost = bagCost(flight, policies, fees)
  const amount = displayPrice(flight, options, policies, fees) ?? priceIn(flight, currency, rates)
  const feeLabel =
    cost.kind === 'fee' || cost.kind === 'generic'
      ? formatPrice(convertUsd(cost.usd, flight, currency, rates), currency)
      : null
  return {
    id: flight.id,
    price: formatPrice(amount, currency),
    badge: baggageBadge(cost, estimateBaggage(flight, policies), withBag, feeLabel),
  }
}

export const unpricedRowView = (flight: Flight, { currency, rates, withBag }: PriceOptions): FlightRowView => ({
  id: flight.id,
  price: formatPrice(priceIn(flight, currency, rates), currency),
  badge: baggageBadge({ kind: 'unknown' }, 'unknown', withBag, null),
})
