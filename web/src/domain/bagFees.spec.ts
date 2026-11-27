import { BAG_FEES, bagFeeFor, chargesPerLeg, genericFeeFor } from './bagFees'
import type { BagFee } from './bagFees'

const exact = (usd: number) => ({ usd, isMinimum: false })
const minimum = (usd: number) => ({ usd, isMinimum: true })

const testFees = new Map<string, BagFee>([
  ['IB', { byScope: { intercontinental: exact(70) }, source: 'https://fees.test', checkedAt: '2026-11-26' }],
  ['AR', { byScope: { regional: exact(40) }, perLeg: true, source: 'https://fees.test', checkedAt: '2026-11-26' }],
])

describe('bagFeeFor', () => {
  it('returns the fee for the airline and scope', () => {
    expect(bagFeeFor('IB', 'intercontinental', testFees)).toEqual(exact(70))
  })

  it('returns null for an unknown airline or scope', () => {
    expect(bagFeeFor('ZZ', 'intercontinental', testFees)).toBeNull()
    expect(bagFeeFor('IB', 'domestic', testFees)).toBeNull()
  })

  it('knows the confirmed fees and which ones are minimums', () => {
    expect(bagFeeFor('JA', 'domestic')).toEqual(minimum(7.75))
    expect(bagFeeFor('AA', 'intercontinental')).toEqual(exact(70))
    expect(bagFeeFor('DL', 'intercontinental')).toEqual(exact(60))
    expect(bagFeeFor('AR', 'domestic')).toEqual(minimum(26.06))
    expect(bagFeeFor('AR', 'regional')).toEqual(exact(40))
    expect(bagFeeFor('AR', 'intercontinental')).toEqual(exact(100))
    expect(bagFeeFor('LA', 'regional')).toEqual(minimum(35))
    expect(bagFeeFor('LA', 'intercontinental')).toEqual(minimum(35))
    expect(bagFeeFor('IB', 'intercontinental')).toEqual(minimum(58))
  })

  it('documents every real entry with an https source and a check date', () => {
    expect(BAG_FEES.size).toBeGreaterThan(0)
    BAG_FEES.forEach((fee) => {
      expect(fee.source).toMatch(/^https:\/\//)
      expect(fee.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })
})

describe('chargesPerLeg', () => {
  it('is true only for airlines that publish the fee per leg', () => {
    expect(chargesPerLeg('AR', testFees)).toBe(true)
    expect(chargesPerLeg('IB', testFees)).toBe(false)
    expect(chargesPerLeg('ZZ', testFees)).toBe(false)
  })

  it('knows that only Aerolíneas Argentinas charges per leg', () => {
    expect([...BAG_FEES.keys()].filter((code) => chargesPerLeg(code))).toEqual(['AR'])
  })
})

const feeOf = (byScope: BagFee['byScope']): BagFee => ({ byScope, source: 'https://fees.test', checkedAt: '2026-11-26' })

describe('genericFeeFor', () => {
  it('is the median of the known fees for the scope', () => {
    const fees = new Map([
      ['AA', feeOf({ intercontinental: exact(70) })],
      ['DL', feeOf({ intercontinental: exact(60) })],
      ['UA', feeOf({ intercontinental: exact(100) })],
    ])
    expect(genericFeeFor('intercontinental', fees)).toBe(70)
  })

  it('averages the two middle fees over an even count', () => {
    const fees = new Map([
      ['AA', feeOf({ intercontinental: exact(70) })],
      ['DL', feeOf({ intercontinental: exact(60) })],
    ])
    expect(genericFeeFor('intercontinental', fees)).toBe(65)
  })

  it('counts minimum fees at their published floor', () => {
    const fees = new Map([
      ['AA', feeOf({ intercontinental: exact(70) })],
      ['LA', feeOf({ intercontinental: minimum(35) })],
      ['DL', feeOf({ intercontinental: exact(60) })],
    ])
    expect(genericFeeFor('intercontinental', fees)).toBe(60)
  })

  it('ignores fees of other scopes', () => {
    const fees = new Map([
      ['AA', feeOf({ intercontinental: exact(70) })],
      ['JA', feeOf({ domestic: minimum(7.75) })],
    ])
    expect(genericFeeFor('domestic', fees)).toBe(7.75)
  })

  it('is null when no airline has a fee for the scope', () => {
    expect(genericFeeFor('regional', new Map())).toBeNull()
    expect(genericFeeFor('regional', new Map([['AA', feeOf({ intercontinental: exact(70) })]]))).toBeNull()
  })

  it('derives from the real table', () => {
    expect(genericFeeFor('intercontinental')).toBe(60)
    expect(genericFeeFor('domestic')).toBeCloseTo(16.905, 3)
    expect(genericFeeFor('regional')).toBe(37.5)
  })
})
