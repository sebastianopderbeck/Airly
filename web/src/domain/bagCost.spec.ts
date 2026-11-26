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
  ['IB', { byScope: { intercontinental: 70 }, source: 'https://fees.test', checkedAt: '2026-11-26' }],
  ['XX', { byScope: { intercontinental: 30 }, source: 'https://fees.test', checkedAt: '2026-11-26' }],
])

const flightWithLegs = (codes: string[]): Flight => {
  const template = makeFlight().legs[0]
  if (!template) throw new Error('fixture without legs')
  return makeFlight({ legs: codes.map((code) => ({ ...template, airline: { code, name: code } })) })
}

describe('bagCost', () => {
  it('is the fee when the airline charges a known amount', () => {
    expect(bagCost(flightWithLegs(['IB']), testPolicies, testFees)).toEqual({ kind: 'fee', usd: 70 })
  })

  it('is included when the policy includes the bag, even with a fee listed', () => {
    expect(bagCost(flightWithLegs(['XX']), includedPolicies, testFees)).toEqual({ kind: 'included' })
  })

  it('falls back to the generic estimate for an airline without a fee', () => {
    expect(bagCost(flightWithLegs(['ZZ']), testPolicies, testFees)).toEqual({ kind: 'generic', usd: 50 })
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
})
