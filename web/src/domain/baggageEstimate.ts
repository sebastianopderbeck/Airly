import type { Flight } from '../api/types'
import { BAGGAGE_POLICIES, policyStatus } from './baggagePolicy'
import type { BaggagePolicy, BaggageStatus } from './baggagePolicy'
import { routeScope } from './routeScope'

export const estimateBaggage = (
  flight: Flight,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
): BaggageStatus => {
  const scope = routeScope(flight.departure.country, flight.arrival.country)
  const statuses = flight.legs.map((leg) => policyStatus(leg.airline.code, scope, policies))
  if (statuses.length === 0) return 'unknown'
  if (statuses.includes('notIncluded')) return 'notIncluded'
  if (statuses.includes('unknown')) return 'unknown'
  return 'included'
}
