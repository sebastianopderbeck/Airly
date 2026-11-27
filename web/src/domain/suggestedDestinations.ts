export const SUGGESTION_CYCLE_MS = 4000

export interface Suggestion {
  code: string
  name: string
}

export const SUGGESTED_DESTINATIONS: ReadonlyArray<Suggestion> = [
  { code: 'MAD', name: 'Madrid' },
  { code: 'MIA', name: 'Miami' },
  { code: 'RIO', name: 'Río de Janeiro' },
  { code: 'SCL', name: 'Santiago' },
  { code: 'NYC', name: 'Nueva York' },
  { code: 'ROM', name: 'Roma' },
  { code: 'BRC', name: 'Bariloche' },
  { code: 'CUN', name: 'Cancún' },
]

export const suggestionsFor = (origin: string): Suggestion[] =>
  SUGGESTED_DESTINATIONS.filter(({ code }) => code !== origin)
