import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import { bagFeeIn, displayPrice } from './flightPrice'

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
    expect(displayPrice(unknownFlight, { currency: 'USD', rates: null, withBag: true })).toBeNull()
  })

  it('adds the fee in dollars', () => {
    expect(displayPrice(feeFlight, { currency: 'USD', rates: null, withBag: true })).toBe(590)
  })

  it('converts price plus fee with the same rate', () => {
    expect(displayPrice(feeFlight, { currency: 'ARS', rates: RATES, withBag: true })).toBe(914500)
  })
})

describe('bagFeeIn', () => {
  it('converts the fee with the flight rate', () => {
    expect(bagFeeIn(feeFlight, { currency: 'ARS', rates: RATES, withBag: true })).toBe(108500)
    expect(bagFeeIn(feeFlight, { currency: 'USD', rates: RATES, withBag: false })).toBe(70)
  })

  it('is null when the cost is not a fee', () => {
    expect(bagFeeIn(unknownFlight, { currency: 'USD', rates: null, withBag: true })).toBeNull()
  })
})
