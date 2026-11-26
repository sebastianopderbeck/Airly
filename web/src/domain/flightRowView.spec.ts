import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import type { BagFee } from './bagFees'
import type { BaggagePolicy } from './baggagePolicy'
import { flightRowView, unpricedRowView } from './flightRowView'

const RATES = { tarjeta: 1550, oficial: 1190 }

const withAirline = (code: string, price = 520): Flight => {
  const template = makeFlight().legs[0]
  if (!template) throw new Error('fixture without legs')
  return makeFlight({ id: `F-${code}`, price, legs: [{ ...template, airline: { code, name: code } }] })
}

const POLICIES: ReadonlyMap<string, BaggagePolicy> = new Map([
  ['IB', { byScope: { intercontinental: 'notIncluded' }, source: 'test', checkedAt: '2026-11-26' }],
])
const FEES: ReadonlyMap<string, BagFee> = new Map([
  ['IB', { byScope: { intercontinental: 70 }, source: 'test', checkedAt: '2026-11-26' }],
])

const FEE_DETAIL = 'Tarifa publicada por la aerolínea · est.'
const UNKNOWN_BAG = { kind: 'unknown', title: 'Valija: sin dato', detail: 'No tenemos datos de esta aerolínea' }

const options = (withBag: boolean, currency: 'USD' | 'ARS' = 'USD') => ({
  currency,
  rates: currency === 'ARS' ? RATES : null,
  withBag,
})

describe('flightRowView', () => {
  it('shows the fee beside the plain price with the filter off', () => {
    expect(flightRowView(withAirline('IB'), options(false), POLICIES, FEES)).toEqual({
      id: 'F-IB',
      price: 'US$ 520',
      bag: { kind: 'fee', title: 'Valija +US$ 70', detail: FEE_DETAIL },
    })
  })

  it('adds the fee to the price with the filter on', () => {
    expect(flightRowView(withAirline('IB'), options(true), POLICIES, FEES)).toEqual({
      id: 'F-IB',
      price: 'US$ 590',
      bag: { kind: 'fee', title: 'Incluye valija +US$ 70', detail: FEE_DETAIL },
    })
  })

  it('formats price and fee in pesos', () => {
    const view = flightRowView(withAirline('IB'), options(true, 'ARS'), POLICIES, FEES)
    expect(view.price).toBe('$ 914.500')
    expect(view.bag.title).toBe('Incluye valija +$ 108.500')
  })

  it('uses the real tables by default', () => {
    expect(flightRowView(withAirline('AA'), options(true)).price).toBe('US$ 590')
  })

  it('prices an airline without a fee with the generic estimate', () => {
    expect(flightRowView(withAirline('ZZ'), options(true))).toEqual({
      id: 'F-ZZ',
      price: 'US$ 580',
      bag: { kind: 'generic', title: 'Incluye valija ~+US$ 60', detail: 'Estimado genérico para vuelos intercontinentales' },
    })
    expect(flightRowView(withAirline('ZZ'), options(false)).bag.title).toBe('Valija ~+US$ 60')
  })

  it('keeps the fare without bag when the cost is unknown', () => {
    expect(flightRowView(withAirline('ZZ'), options(true), POLICIES, new Map())).toEqual({
      id: 'F-ZZ',
      price: 'US$ 520',
      bag: UNKNOWN_BAG,
    })
  })
})

describe('unpricedRowView', () => {
  it('shows the fare without bag and the unknown bag icon', () => {
    expect(unpricedRowView(withAirline('IB'), options(true, 'ARS'))).toEqual({
      id: 'F-IB',
      price: '$ 806.000',
      bag: UNKNOWN_BAG,
    })
  })
})
