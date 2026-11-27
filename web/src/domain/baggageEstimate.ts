import type { Flight } from '../api/types'
import { BAGGAGE_POLICIES, policyStatus } from './baggagePolicy'
import type { BaggagePolicy, BaggageStatus } from './baggagePolicy'
import { routeScope } from './routeScope'

export const estimateBaggage = (
  flight: Flight,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
): BaggageStatus => {
  const [firstLeg] = flight.legs
  if (firstLeg === undefined) return 'unknown'
  return policyStatus(firstLeg.airline.code, routeScope(flight.departure.country, flight.arrival.country), policies)
}
