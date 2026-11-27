import { makeFlight } from '../test/fixtures'
import { isArgentineDomestic, routeScope, SOUTH_AMERICA_COUNTRIES } from './routeScope'

describe('routeScope', () => {
  it('classifies domestic, regional and intercontinental trips', () => {
    expect(routeScope('AR', 'AR')).toBe('domestic')
    expect(routeScope('AR', 'CL')).toBe('regional')
    expect(routeScope('AR', 'ES')).toBe('intercontinental')
    expect(routeScope('US', 'ES')).toBe('intercontinental')
  })

  it('lists the South American countries', () => {
    expect([...SOUTH_AMERICA_COUNTRIES].sort()).toEqual(
      ['AR', 'BO', 'BR', 'CL', 'CO', 'EC', 'FK', 'GF', 'GY', 'PE', 'PY', 'SR', 'UY', 'VE'],
    )
  })

  it('detects Argentine domestic flights', () => {
    const domestic = makeFlight({
      departure: { airport: 'AEP', country: 'AR', at: '2027-03-06T06:10:00' },
      arrival: { airport: 'MDZ', country: 'AR', at: '2027-03-06T08:10:00' },
    })
    const international = makeFlight({
      departure: { airport: 'EZE', country: 'AR', at: '2027-03-06T06:10:00' },
      arrival: { airport: 'SCL', country: 'CL', at: '2027-03-06T08:10:00' },
    })
    expect(isArgentineDomestic(domestic)).toBe(true)
    expect(isArgentineDomestic(international)).toBe(false)
  })
})
