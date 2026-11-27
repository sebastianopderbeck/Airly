import type { Flight } from '../api/types'
import { BAG_FEES, bagFeeFor, chargesPerLeg, genericFeeFor } from './bagFees'
import type { BagFee } from './bagFees'
import { BAGGAGE_POLICIES, policyStatus } from './baggagePolicy'
import type { BaggagePolicy } from './baggagePolicy'
import { routeScope } from './routeScope'

export type BagCost =
  | { kind: 'included' }
  | { kind: 'fee'; usd: number; isMinimum: boolean }
  | { kind: 'generic'; usd: number }
  | { kind: 'unknown' }

const UNKNOWN: BagCost = { kind: 'unknown' }

const legsFlownBy = (flight: Flight, airlineCode: string): number =>
  flight.legs.filter((leg) => leg.airline.code === airlineCode).length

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
  const fee = bagFeeFor(airlineCode, scope, fees)
  if (fee !== null) {
    const timesCharged = chargesPerLeg(airlineCode, fees) ? legsFlownBy(flight, airlineCode) : 1
    return { kind: 'fee', usd: fee.usd * timesCharged, isMinimum: fee.isMinimum }
  }
  const genericUsd = genericFeeFor(scope, fees)
  return genericUsd === null ? UNKNOWN : { kind: 'generic', usd: genericUsd }
}
