import { BAGGAGE_POLICIES, policyStatus } from './baggagePolicy'

describe('baggagePolicy', () => {
  it('knows low-cost carriers do not include a checked bag', () => {
    expect(policyStatus('FO', 'domestic')).toBe('notIncluded')
    expect(policyStatus('JA', 'regional')).toBe('notIncluded')
  })

  it('knows the researched carriers do not include a checked bag on their confirmed scopes', () => {
    expect(policyStatus('FO', 'regional')).toBe('notIncluded')
    expect(policyStatus('JA', 'regional')).toBe('notIncluded')
    expect(policyStatus('AA', 'intercontinental')).toBe('notIncluded')
    expect(policyStatus('DL', 'intercontinental')).toBe('notIncluded')
    expect(policyStatus('IB', 'intercontinental')).toBe('notIncluded')
    expect(policyStatus('KL', 'intercontinental')).toBe('notIncluded')
    expect(policyStatus('LH', 'intercontinental')).toBe('notIncluded')
  })

  it('keeps unconfirmed scopes of researched carriers unknown', () => {
    expect(policyStatus('AA', 'regional')).toBe('unknown')
    expect(policyStatus('AR', 'domestic')).toBe('unknown')
  })

  it('returns unknown for airlines without a policy', () => {
    expect(policyStatus('ZZ', 'domestic')).toBe('unknown')
  })

  it('returns unknown for scopes not confirmed for a known airline', () => {
    const policies = new Map([['XX', { byScope: { domestic: 'included' as const }, source: 'https://x.test', checkedAt: '2026-11-26' }]])
    expect(policyStatus('XX', 'domestic', policies)).toBe('included')
    expect(policyStatus('XX', 'regional', policies)).toBe('unknown')
  })

  it('records an https source and a check date for every policy', () => {
    expect(
      [...BAGGAGE_POLICIES.values()].every(
        (policy) => policy.source.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(policy.checkedAt),
      ),
    ).toBe(true)
  })
})
