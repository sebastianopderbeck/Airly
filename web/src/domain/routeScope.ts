import type { Flight } from '../api/types'

export type RouteScope = 'domestic' | 'regional' | 'intercontinental'

export const SOUTH_AMERICA_COUNTRIES: ReadonlySet<string> = new Set([
  'AR', 'BO', 'BR', 'CL', 'CO', 'EC', 'FK', 'GF', 'GY', 'PE', 'PY', 'SR', 'UY', 'VE',
])

const ARGENTINA = 'AR'

export const routeScope = (originCountry: string, destinationCountry: string): RouteScope => {
  if (originCountry === ARGENTINA && destinationCountry === ARGENTINA) return 'domestic'
  if (SOUTH_AMERICA_COUNTRIES.has(originCountry) && SOUTH_AMERICA_COUNTRIES.has(destinationCountry)) {
    return 'regional'
  }
  return 'intercontinental'
}

export const isArgentineDomestic = (flight: Pick<Flight, 'departure' | 'arrival'>): boolean =>
  routeScope(flight.departure.country, flight.arrival.country) === 'domestic'
