import type { Flight } from '../api/types'
import type { DaySummary } from './monthPrices'

export type Highlight = 'fair' | 'cheap' | 'fast'

export type PriceOf = (flight: Flight) => number | null

export interface RankedFlight {
  flight: Flight
  highlights: Highlight[]
}

interface Candidate {
  flight: Flight
  price: number
  duration: number
  date: string
}

interface Scored extends Candidate {
  score: number
}

const toCandidates = (flights: readonly Flight[], priceOf: PriceOf, date = ''): Candidate[] =>
  flights.flatMap((flight): Candidate[] => {
    const price = priceOf(flight)
    return price === null ? [] : [{ flight, price, duration: flight.durationMinutes, date }]
  })

const normalize = (value: number, min: number, max: number): number => (max === min ? 0 : (value - min) / (max - min))

const byPriceThenDuration = (a: Candidate, b: Candidate): number => a.price - b.price || a.duration - b.duration

const byDurationThenPrice = (a: Candidate, b: Candidate): number => a.duration - b.duration || a.price - b.price

const byScore = (a: Scored, b: Scored): number =>
  a.score - b.score || byPriceThenDuration(a, b) || a.date.localeCompare(b.date)

const bestOf = <T>(items: readonly T[], compare: (a: T, b: T) => number): T | null =>
  items.reduce<T | null>((best, item) => (best === null || compare(item, best) < 0 ? item : best), null)

const fairestCandidate = (candidates: readonly Candidate[]): Candidate | null => {
  const prices = candidates.map((candidate) => candidate.price)
  const durations = candidates.map((candidate) => candidate.duration)
  const [minPrice, maxPrice] = [Math.min(...prices), Math.max(...prices)]
  const [minDuration, maxDuration] = [Math.min(...durations), Math.max(...durations)]
  const scored = candidates.map(
    (candidate): Scored => ({
      ...candidate,
      score: normalize(candidate.price, minPrice, maxPrice) + normalize(candidate.duration, minDuration, maxDuration),
    }),
  )
  return bestOf(scored, byScore)
}

export const fairestFlight = (flights: readonly Flight[], priceOf: PriceOf): Flight | null =>
  fairestCandidate(toCandidates(flights, priceOf))?.flight ?? null

export const cheapestFlight = (flights: readonly Flight[], priceOf: PriceOf): Flight | null =>
  bestOf(toCandidates(flights, priceOf), byPriceThenDuration)?.flight ?? null

export const fastestFlight = (flights: readonly Flight[], priceOf: PriceOf): Flight | null =>
  bestOf(toCandidates(flights, priceOf), byDurationThenPrice)?.flight ?? null

export const orderDayFlights = (flights: readonly Flight[], priceOf: PriceOf): RankedFlight[] => {
  const candidates = toCandidates(flights, priceOf)
  const picks: [Highlight, Flight | null][] = [
    ['fair', fairestCandidate(candidates)?.flight ?? null],
    ['cheap', bestOf(candidates, byPriceThenDuration)?.flight ?? null],
    ['fast', bestOf(candidates, byDurationThenPrice)?.flight ?? null],
  ]
  const highlighted = new Map<Flight, Highlight[]>()
  picks.forEach(([highlight, flight]) => {
    if (flight !== null) highlighted.set(flight, [...(highlighted.get(flight) ?? []), highlight])
  })
  const top = [...highlighted].map(([flight, highlights]): RankedFlight => ({ flight, highlights }))
  const rest = candidates
    .filter((candidate) => !highlighted.has(candidate.flight))
    .sort(byPriceThenDuration)
    .map((candidate): RankedFlight => ({ flight: candidate.flight, highlights: [] }))
  return [...top, ...rest]
}

export const monthFairestDate = (summaries: readonly DaySummary[], priceOf: PriceOf): string | null => {
  const candidates = summaries
    .filter((summary) => summary.state === 'ok')
    .flatMap((summary) => toCandidates(summary.flights, priceOf, summary.date))
  return fairestCandidate(candidates)?.date ?? null
}
