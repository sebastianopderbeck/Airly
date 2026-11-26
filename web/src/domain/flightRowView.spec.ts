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
      badge: { tone: 'neutral', label: 'Valija +US$ 70 · est.' },
    })
  })

  it('adds the fee to the price with the filter on', () => {
    expect(flightRowView(withAirline('IB'), options(true), POLICIES, FEES)).toEqual({
      id: 'F-IB',
      price: 'US$ 590',
      badge: { tone: 'positive', label: 'Incluye valija (+US$ 70) · est.' },
    })
  })

  it('formats price and fee in pesos', () => {
    const view = flightRowView(withAirline('IB'), options(true, 'ARS'), POLICIES, FEES)
    expect(view.price).toBe('$ 914.500')
    expect(view.badge.label).toBe('Incluye valija (+$ 108.500) · est.')
  })

  it('uses the real tables by default', () => {
    expect(flightRowView(withAirline('AA'), options(true)).price).toBe('US$ 590')
  })

  it('prices an airline without a fee with the generic estimate', () => {
    expect(flightRowView(withAirline('ZZ'), options(true))).toEqual({
      id: 'F-ZZ',
      price: 'US$ 585',
      badge: { tone: 'positive', label: 'Incluye valija (~+US$ 65) · est. genérica' },
    })
    expect(flightRowView(withAirline('ZZ'), options(false)).badge.label).toBe('Valija ~US$ 65 · est. genérica')
  })

  it('keeps the fare without bag when the cost is unknown', () => {
    expect(flightRowView(withAirline('ZZ'), options(true), POLICIES, new Map())).toEqual({
      id: 'F-ZZ',
      price: 'US$ 520',
      badge: { tone: 'neutral', label: 'Valija: sin dato · est.' },
    })
  })
})

describe('unpricedRowView', () => {
  it('shows the fare without bag and the unknown badge', () => {
    expect(unpricedRowView(withAirline('IB'), options(true, 'ARS'))).toEqual({
      id: 'F-IB',
      price: '$ 806.000',
      badge: { tone: 'neutral', label: 'Valija: sin dato · est.' },
    })
  })
})
