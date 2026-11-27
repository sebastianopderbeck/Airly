import type { Flight } from '../api/types'

export type StopsFilter = 'direct' | 'upToOne'

export const DEFAULT_STOPS_FILTER: StopsFilter = 'upToOne'

const MAX_STOPS_BY_FILTER: Readonly<Record<StopsFilter, number>> = {
  direct: 0,
  upToOne: 1,
}

export const isStopsFilter = (value: string): value is StopsFilter => Object.hasOwn(MAX_STOPS_BY_FILTER, value)

export const matchesStops = (flight: Pick<Flight, 'stops'>, filter: StopsFilter): boolean =>
  flight.stops <= MAX_STOPS_BY_FILTER[filter]
