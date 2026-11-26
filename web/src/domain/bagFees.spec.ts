import { BAG_FEES, bagFeeFor, genericFeeFor } from './bagFees'
import type { BagFee } from './bagFees'

const testFees = new Map<string, BagFee>([
  ['IB', { byScope: { intercontinental: 70 }, source: 'https://fees.test', checkedAt: '2026-11-26' }],
])

describe('bagFeeFor', () => {
  it('returns the fee for the airline and scope', () => {
    expect(bagFeeFor('IB', 'intercontinental', testFees)).toBe(70)
  })

  it('returns null for an unknown airline or scope', () => {
    expect(bagFeeFor('ZZ', 'intercontinental', testFees)).toBeNull()
    expect(bagFeeFor('IB', 'domestic', testFees)).toBeNull()
  })

  it('knows the confirmed fees', () => {
    expect(bagFeeFor('JA', 'domestic')).toBe(8.16)
    expect(bagFeeFor('AA', 'intercontinental')).toBe(70)
    expect(bagFeeFor('DL', 'intercontinental')).toBe(60)
    expect(bagFeeFor('AR', 'domestic')).toBe(26.06)
    expect(bagFeeFor('AR', 'regional')).toBe(40)
    expect(bagFeeFor('AR', 'intercontinental')).toBe(100)
    expect(bagFeeFor('LA', 'regional')).toBe(35)
    expect(bagFeeFor('LA', 'intercontinental')).toBe(35)
    expect(bagFeeFor('IB', 'intercontinental')).toBe(58)
  })

  it('documents every real entry with an https source and a check date', () => {
    expect(BAG_FEES.size).toBeGreaterThan(0)
    BAG_FEES.forEach((fee) => {
      expect(fee.source).toMatch(/^https:\/\//)
      expect(fee.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })
})

const feeOf = (byScope: BagFee['byScope']): BagFee => ({ byScope, source: 'https://fees.test', checkedAt: '2026-11-26' })

describe('genericFeeFor', () => {
  it('is the median of the known fees for the scope', () => {
    const fees = new Map([
      ['AA', feeOf({ intercontinental: 70 })],
      ['DL', feeOf({ intercontinental: 60 })],
      ['UA', feeOf({ intercontinental: 100 })],
    ])
    expect(genericFeeFor('intercontinental', fees)).toBe(70)
  })

  it('averages the two middle fees over an even count', () => {
    const fees = new Map([
      ['AA', feeOf({ intercontinental: 70 })],
      ['DL', feeOf({ intercontinental: 60 })],
    ])
    expect(genericFeeFor('intercontinental', fees)).toBe(65)
  })

  it('ignores fees of other scopes', () => {
    const fees = new Map([
      ['AA', feeOf({ intercontinental: 70 })],
      ['JA', feeOf({ domestic: 8.16 })],
    ])
    expect(genericFeeFor('domestic', fees)).toBe(8.16)
  })

  it('is null when no airline has a fee for the scope', () => {
    expect(genericFeeFor('regional', new Map())).toBeNull()
    expect(genericFeeFor('regional', new Map([['AA', feeOf({ intercontinental: 70 })]]))).toBeNull()
  })

  it('derives from the real table', () => {
    expect(genericFeeFor('intercontinental')).toBe(60)
    expect(genericFeeFor('domestic')).toBe(17.11)
    expect(genericFeeFor('regional')).toBe(37.5)
  })
})
