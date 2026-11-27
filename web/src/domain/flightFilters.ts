import type { Flight } from '../api/types'
import { DEFAULT_STOPS_FILTER, matchesStops } from './stopsFilter'
import type { StopsFilter } from './stopsFilter'

export interface FlightFilters {
  stops: StopsFilter
  withBag: boolean
}

export const DEFAULT_FILTERS: FlightFilters = { stops: DEFAULT_STOPS_FILTER, withBag: false }

export const matchesFilters = (flight: Flight, filters: FlightFilters): boolean => matchesStops(flight, filters.stops)
