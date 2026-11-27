import type { Flight } from '../api/types'
import { makeFlight } from '../test/fixtures'
import type { BaggagePolicy } from './baggagePolicy'
import { estimateBaggage } from './baggageEstimate'

const inc: BaggagePolicy = {
  byScope: { domestic: 'included', regional: 'included', intercontinental: 'included' },
  source: 'https://included.test',
  checkedAt: '2026-11-26',
}
const notInc: BaggagePolicy = {
  byScope: { domestic: 'notIncluded', regional: 'notIncluded', intercontinental: 'notIncluded' },
  source: 'https://not-included.test',
  checkedAt: '2026-11-26',
}
const testPolicies = new Map([
  ['XX', inc],
  ['YY', notInc],
])

const flightWithLegs = (codes: string[]): Flight => {
  const base = makeFlight()
  const template = base.legs[0]
  if (!template) throw new Error('fixture without legs')
  return makeFlight({
    legs: codes.map((code) => ({ ...template, airline: { code, name: code } })),
  })
}

describe('estimateBaggage', () => {
  it('follows the policy of the airline of the first leg', () => {
    expect(estimateBaggage(flightWithLegs(['XX']), testPolicies)).toBe('included')
    expect(estimateBaggage(flightWithLegs(['YY']), testPolicies)).toBe('notIncluded')
    expect(estimateBaggage(flightWithLegs(['ZZ']), testPolicies)).toBe('unknown')
  })

  it('ignores the airlines of later legs', () => {
    expect(estimateBaggage(flightWithLegs(['XX', 'YY']), testPolicies)).toBe('included')
    expect(estimateBaggage(flightWithLegs(['XX', 'ZZ']), testPolicies)).toBe('included')
    expect(estimateBaggage(flightWithLegs(['YY', 'XX']), testPolicies)).toBe('notIncluded')
    expect(estimateBaggage(flightWithLegs(['ZZ', 'YY']), testPolicies)).toBe('unknown')
  })

  it('uses the route scope of the itinerary', () => {
    const regionalOnly = new Map<string, BaggagePolicy>([
      ['XX', { byScope: { regional: 'included' }, source: 'https://x.test', checkedAt: '2026-11-26' }],
    ])
    const regional = makeFlight({
      arrival: { airport: 'SCL', country: 'CL', at: '2027-03-06T08:10:00' },
      legs: flightWithLegs(['XX']).legs,
    })
    expect(estimateBaggage(regional, regionalOnly)).toBe('included')
    expect(estimateBaggage(flightWithLegs(['XX']), regionalOnly)).toBe('unknown')
  })

  it('is unknown when the flight has no legs', () => {
    expect(estimateBaggage(makeFlight({ legs: [] }), testPolicies)).toBe('unknown')
  })
})
