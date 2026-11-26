import { BAG_FEES, bagFeeFor } from './bagFees'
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
  })

  it('documents every real entry with an https source and a check date', () => {
    expect(BAG_FEES.size).toBeGreaterThan(0)
    BAG_FEES.forEach((fee) => {
      expect(fee.source).toMatch(/^https:\/\//)
      expect(fee.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })
})
