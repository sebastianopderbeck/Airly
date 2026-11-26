import type { Flight } from '../api/types'
import { BAG_FEES, bagFeeFor } from './bagFees'
import type { BagFee } from './bagFees'
import { BAGGAGE_POLICIES, policyStatus } from './baggagePolicy'
import type { BaggagePolicy } from './baggagePolicy'
import { routeScope } from './routeScope'

export type BagCost = { kind: 'included' } | { kind: 'fee'; usd: number } | { kind: 'unknown' }

const UNKNOWN: BagCost = { kind: 'unknown' }

export const bagCost = (
  flight: Flight,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): BagCost => {
  const [firstLeg] = flight.legs
  if (firstLeg === undefined) return UNKNOWN
  const airlineCode = firstLeg.airline.code
  const scope = routeScope(flight.departure.country, flight.arrival.country)
  if (policyStatus(airlineCode, scope, policies) === 'included') return { kind: 'included' }
  const usd = bagFeeFor(airlineCode, scope, fees)
  return usd === null ? UNKNOWN : { kind: 'fee', usd }
}
