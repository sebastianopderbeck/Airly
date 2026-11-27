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
  ['IB', { byScope: { intercontinental: { usd: 70, isMinimum: false } }, source: 'test', checkedAt: '2026-11-26' }],
])

const FEE_DETAIL = 'Tarifa publicada por la aerolínea · est.'
const UNKNOWN_BAG = { kind: 'unknown', title: 'Valija: sin dato', detail: 'No tenemos datos de esta aerolínea' }
const NOT_INCLUDED_BAG = {
  kind: 'notIncluded',
  title: 'Sin valija incluida',
  detail: 'Costo de la valija sin dato · est.',
}

const options = (withBag: boolean, currency: 'USD' | 'ARS' = 'USD') => ({
  currency,
  rates: currency === 'ARS' ? RATES : null,
  withBag,
})

describe('flightRowView', () => {
  it('shows the fee beside the plain price with the filter off', () => {
    expect(flightRowView(withAirline('IB'), options(false), [], POLICIES, FEES)).toEqual({
      id: 'F-IB',
      highlights: [],
      linkLabel: 'IB, US$ 520, abre Google Flights en otra pestaña',
      price: 'US$ 520',
      bag: { kind: 'fee', title: 'Valija +US$ 70', detail: FEE_DETAIL },
    })
  })

  it('adds the fee to the price with the filter on', () => {
    expect(flightRowView(withAirline('IB'), options(true), [], POLICIES, FEES)).toEqual({
      id: 'F-IB',
      highlights: [],
      linkLabel: 'IB, US$ 590, abre Google Flights en otra pestaña',
      price: 'US$ 590',
      bag: { kind: 'fee', title: 'Incluye valija +US$ 70', detail: FEE_DETAIL },
    })
  })

  it('formats price and fee in pesos', () => {
    const view = flightRowView(withAirline('IB'), options(true, 'ARS'), [], POLICIES, FEES)
    expect(view.price).toBe('$ 914.500')
    expect(view.bag.title).toBe('Incluye valija +$ 108.500')
  })

  it('uses the real tables by default', () => {
    expect(flightRowView(withAirline('AA'), options(true)).price).toBe('US$ 590')
  })

  it('shows a minimum fee from the real table as a floor', () => {
    expect(flightRowView(withAirline('LA'), options(false)).bag).toEqual({
      kind: 'fee',
      title: 'Valija desde +US$ 35',
      detail: 'Tarifa mínima publicada por la aerolínea · est.',
    })
    expect(flightRowView(withAirline('LA'), options(true)).bag.title).toBe('Incluye valija desde +US$ 35')
    expect(flightRowView(withAirline('LA'), options(true, 'ARS')).bag.title).toBe('Incluye valija desde +$ 54.250')
  })

  it('adds the per-leg fee once for each leg of that airline', () => {
    const template = makeFlight().legs[0]
    if (!template) throw new Error('fixture without legs')
    const arLeg = { ...template, airline: { code: 'AR', name: 'Aerolíneas Argentinas' } }
    const view = flightRowView(makeFlight({ id: 'F-AR', legs: [arLeg, arLeg] }), options(true))
    expect(view.price).toBe('US$ 720')
    expect(view.bag.title).toBe('Incluye valija +US$ 200')
  })

  it('prices an airline without a fee with the generic estimate', () => {
    expect(flightRowView(withAirline('ZZ'), options(true))).toEqual({
      id: 'F-ZZ',
      highlights: [],
      linkLabel: 'ZZ, US$ 580, abre Google Flights en otra pestaña',
      price: 'US$ 580',
      bag: { kind: 'generic', title: 'Incluye valija ~+US$ 60', detail: 'Estimado genérico para vuelos intercontinentales' },
    })
    expect(flightRowView(withAirline('ZZ'), options(false)).bag.title).toBe('Valija ~+US$ 60')
  })

  it('keeps the fare without bag when the cost is unknown', () => {
    expect(flightRowView(withAirline('ZZ'), options(true), [], POLICIES, new Map())).toEqual({
      id: 'F-ZZ',
      highlights: [],
      linkLabel: 'ZZ, US$ 520, abre Google Flights en otra pestaña',
      price: 'US$ 520',
      bag: UNKNOWN_BAG,
    })
  })
})

describe('flightRowView highlights', () => {
  it('carries the given highlights', () => {
    expect(flightRowView(withAirline('ZZ'), options(false), ['fair', 'cheap']).highlights).toEqual(['fair', 'cheap'])
  })

  it('has no highlights by default', () => {
    expect(flightRowView(withAirline('ZZ'), options(false)).highlights).toEqual([])
  })
})

describe('unpricedRowView', () => {
  it('shows the fare without bag and the unknown bag icon for an airline without data', () => {
    expect(unpricedRowView(withAirline('ZZ'), options(true, 'ARS'), POLICIES)).toEqual({
      id: 'F-ZZ',
      highlights: [],
      price: '$ 806.000',
      linkLabel: 'ZZ, $ 806.000, abre Google Flights en otra pestaña',
      bag: UNKNOWN_BAG,
    })
  })

  it('shows a bag known not to be included with its own icon', () => {
    expect(unpricedRowView(withAirline('IB'), options(true, 'ARS'), POLICIES)).toEqual({
      id: 'F-IB',
      highlights: [],
      price: '$ 806.000',
      linkLabel: 'IB, $ 806.000, abre Google Flights en otra pestaña',
      bag: NOT_INCLUDED_BAG,
    })
  })

  it('uses the real policies by default', () => {
    expect(unpricedRowView(withAirline('IB'), options(true)).bag).toEqual(NOT_INCLUDED_BAG)
  })
})

describe('flightRowView linkLabel', () => {
  it('names the link by airlines and displayed price', () => {
    const template = makeFlight().legs[0]
    if (!template) throw new Error('fixture without legs')
    const flight = makeFlight({ id: 'F-X', legs: [{ ...template, airline: { code: 'UX', name: 'Air Europa' } }] })
    expect(flightRowView(flight, options(false)).linkLabel).toBe('Air Europa, US$ 520, abre Google Flights en otra pestaña')
    expect(flightRowView(flight, options(true, 'ARS')).linkLabel).toMatch(
      /^Air Europa, \$ [\d.]+, abre Google Flights en otra pestaña$/,
    )
  })

  it('also names the link of unpriced rows', () => {
    expect(unpricedRowView(withAirline('ZZ'), options(true)).linkLabel).toBe('ZZ, US$ 520, abre Google Flights en otra pestaña')
  })
})
