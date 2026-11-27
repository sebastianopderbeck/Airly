import { SUGGESTED_DESTINATIONS, suggestionsFor } from './suggestedDestinations'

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
