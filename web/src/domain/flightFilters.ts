import type { Flight } from '../api/types'
import { estimateBaggage } from './baggageEstimate'
import { DEFAULT_STOPS_FILTER, matchesStops } from './stopsFilter'
import type { StopsFilter } from './stopsFilter'

export interface FlightFilters {
  stops: StopsFilter
  bagIncluded: boolean
}

export const DEFAULT_FILTERS: FlightFilters = { stops: DEFAULT_STOPS_FILTER, bagIncluded: false }

export const matchesFilters = (flight: Flight, filters: FlightFilters): boolean =>
  matchesStops(flight, filters.stops) && (!filters.bagIncluded || estimateBaggage(flight) === 'included')
