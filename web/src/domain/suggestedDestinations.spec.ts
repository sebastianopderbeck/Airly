import { SUGGESTED_DESTINATIONS, SUGGESTION_CYCLE_MS, suggestionsFor } from './suggestedDestinations'

describe('suggestionsFor', () => {
  it('returns the eight suggestions when the origin is not in the list', () => {
    expect(suggestionsFor('BUE')).toHaveLength(8)
  })

  it('omits the suggestion that matches the origin', () => {
    const codes = suggestionsFor('MAD').map(({ code }) => code)
    expect(codes).toHaveLength(7)
    expect(codes).not.toContain('MAD')
  })

  it('keeps the order of the list', () => {
    expect(suggestionsFor('BUE').map(({ code }) => code)).toEqual([
      'MAD',
      'MIA',
      'RIO',
      'SCL',
      'NYC',
      'ROM',
      'BRC',
      'CUN',
    ])
    expect(suggestionsFor('MIA')).toEqual(SUGGESTED_DESTINATIONS.filter(({ code }) => code !== 'MIA'))
  })

  it('names the destinations', () => {
    expect(suggestionsFor('BUE').map(({ name }) => name)).toEqual([
      'Madrid',
      'Miami',
      'Río de Janeiro',
      'Santiago',
      'Nueva York',
      'Roma',
      'Bariloche',
      'Cancún',
    ])
  })
})

describe('SUGGESTION_CYCLE_MS', () => {
  it('shows each suggestion for about four seconds', () => {
    expect(SUGGESTION_CYCLE_MS).toBe(4000)
  })
})
