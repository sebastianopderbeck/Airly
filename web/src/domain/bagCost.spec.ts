import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import { bagCost } from './bagCost'
import type { BagFee } from './bagFees'
import type { BaggagePolicy } from './baggagePolicy'

const testPolicies = new Map<string, BaggagePolicy>([
  ['IB', { byScope: { intercontinental: 'notIncluded' }, source: 'https://ib.test', checkedAt: '2026-11-26' }],
])
const includedPolicies = new Map<string, BaggagePolicy>([
  ['XX', { byScope: { intercontinental: 'included' }, source: 'https://xx.test', checkedAt: '2026-11-26' }],
])
const testFees = new Map<string, BagFee>([
  ['IB', { byScope: { intercontinental: { usd: 70, isMinimum: false } }, source: 'https://fees.test', checkedAt: '2026-11-26' }],
  ['XX', { byScope: { intercontinental: { usd: 30, isMinimum: false } }, source: 'https://fees.test', checkedAt: '2026-11-26' }],
  ['LA', { byScope: { intercontinental: { usd: 35, isMinimum: true } }, source: 'https://fees.test', checkedAt: '2026-11-26' }],
  [
    'AR',
    {
      byScope: { intercontinental: { usd: 100, isMinimum: false } },
      perLeg: true,
      source: 'https://fees.test',
      checkedAt: '2026-11-26',
    },
  ],
])

const flightWithLegs = (codes: string[]): Flight => {
  const template = makeFlight().legs[0]
  if (!template) throw new Error('fixture without legs')
  return makeFlight({ legs: codes.map((code) => ({ ...template, airline: { code, name: code } })) })
}

describe('bagCost', () => {
  it('is the fee when the airline charges a known amount', () => {
    expect(bagCost(flightWithLegs(['IB']), testPolicies, testFees)).toEqual({ kind: 'fee', usd: 70, isMinimum: false })
  })

  it('carries a minimum fee as a minimum', () => {
    expect(bagCost(flightWithLegs(['LA']), testPolicies, testFees)).toEqual({ kind: 'fee', usd: 35, isMinimum: true })
  })

  it('charges a per-leg airline once for each of its legs', () => {
    expect(bagCost(flightWithLegs(['AR']), testPolicies, testFees)).toEqual({ kind: 'fee', usd: 100, isMinimum: false })
    expect(bagCost(flightWithLegs(['AR', 'AR']), testPolicies, testFees)).toEqual({
      kind: 'fee',
      usd: 200,
      isMinimum: false,
    })
    expect(bagCost(flightWithLegs(['AR', 'IB']), testPolicies, testFees)).toEqual({
      kind: 'fee',
      usd: 100,
      isMinimum: false,
    })
  })

  it('charges other airlines once for the whole itinerary', () => {
    expect(bagCost(flightWithLegs(['IB', 'IB']), testPolicies, testFees)).toEqual({
      kind: 'fee',
      usd: 70,
      isMinimum: false,
    })
  })

  it('is included when the policy includes the bag, even with a fee listed', () => {
    expect(bagCost(flightWithLegs(['XX']), includedPolicies, testFees)).toEqual({ kind: 'included' })
  })

  it('falls back to the generic estimate for an airline without a fee', () => {
    expect(bagCost(flightWithLegs(['ZZ']), testPolicies, testFees)).toEqual({ kind: 'generic', usd: 52.5 })
  })

  it('does not multiply the generic estimate by legs', () => {
    expect(bagCost(flightWithLegs(['ZZ', 'ZZ']), testPolicies, testFees)).toEqual({ kind: 'generic', usd: 52.5 })
  })

  it('is unknown when no airline has a fee for the scope', () => {
    expect(bagCost(flightWithLegs(['ZZ']), testPolicies, new Map())).toEqual({ kind: 'unknown' })
  })

  it('uses the airline of the first leg', () => {
    expect(bagCost(flightWithLegs(['IB', 'ZZ']), testPolicies, testFees).kind).toBe('fee')
    expect(bagCost(flightWithLegs(['ZZ', 'IB']), testPolicies, testFees).kind).toBe('generic')
  })

  it('is unknown without legs', () => {
    expect(bagCost(makeFlight({ legs: [] }), testPolicies, testFees)).toEqual({ kind: 'unknown' })
  })

  it('charges Aerolíneas Argentinas per leg with the real table', () => {
    expect(bagCost(flightWithLegs(['AR', 'AR']))).toEqual({ kind: 'fee', usd: 200, isMinimum: false })
  })
})
