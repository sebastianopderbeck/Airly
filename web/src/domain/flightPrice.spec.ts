import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import { displayPrice } from './flightPrice'

const RATES = { tarjeta: 1550, oficial: 1190 }

const withAirline = (code: string, price = 520): Flight => {
  const template = makeFlight().legs[0]
  if (!template) throw new Error('fixture without legs')
  return makeFlight({ price, legs: [{ ...template, airline: { code, name: code } }] })
}

const unknownFlight = withAirline('ZZ')
const feeFlight = withAirline('AA')

describe('displayPrice', () => {
  it('is the plain price without bag', () => {
    expect(displayPrice(unknownFlight, { currency: 'USD', rates: null, withBag: false })).toBe(520)
  })

  it('is null for an unknown bag cost with bag', () => {
    expect(displayPrice(unknownFlight, { currency: 'USD', rates: null, withBag: true }, undefined, new Map())).toBeNull()
  })

  it('adds the generic estimate for an airline without a fee', () => {
    expect(displayPrice(unknownFlight, { currency: 'USD', rates: null, withBag: true })).toBe(580)
  })

  it('adds the fee in dollars', () => {
    expect(displayPrice(feeFlight, { currency: 'USD', rates: null, withBag: true })).toBe(590)
  })

  it('adds a per-leg fee once for each leg of that airline', () => {
    const template = makeFlight().legs[0]
    if (!template) throw new Error('fixture without legs')
    const arLeg = { ...template, airline: { code: 'AR', name: 'Aerolíneas Argentinas' } }
    const arFlight = makeFlight({ price: 520, legs: [arLeg, arLeg] })
    expect(displayPrice(arFlight, { currency: 'USD', rates: null, withBag: true })).toBe(720)
  })

  it('rounds a total with a fractional fee to whole dollars', () => {
    const domesticUnknown = makeFlight({
      price: 520,
      arrival: { airport: 'COR', country: 'AR', at: '2027-03-06T08:00:00' },
      legs: unknownFlight.legs,
    })
    expect(displayPrice(domesticUnknown, { currency: 'USD', rates: null, withBag: true })).toBe(537)
  })

  it('converts price plus fee with the same rate', () => {
    expect(displayPrice(feeFlight, { currency: 'ARS', rates: RATES, withBag: true })).toBe(914500)
  })
})
