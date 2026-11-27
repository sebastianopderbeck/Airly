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

interface Ranges {
  minPrice: number
  rangePrice: number
  minDuration: number
  rangeDuration: number
}

const rangesOf = (candidates: readonly Candidate[]): Ranges => {
  const prices = candidates.map((candidate) => candidate.price)
  const durations = candidates.map((candidate) => candidate.duration)
  const [minPrice, minDuration] = [Math.min(...prices), Math.min(...durations)]
  return {
    minPrice,
    rangePrice: Math.max(...prices) - minPrice || 1,
    minDuration,
    rangeDuration: Math.max(...durations) - minDuration || 1,
  }
}

const scoreOf = (candidate: Candidate, ranges: Ranges): number =>
  (candidate.price - ranges.minPrice) * ranges.rangeDuration +
  (candidate.duration - ranges.minDuration) * ranges.rangePrice

const byPriceThenDuration = (a: Candidate, b: Candidate): number => a.price - b.price || a.duration - b.duration

const byDurationThenPrice = (a: Candidate, b: Candidate): number => a.duration - b.duration || a.price - b.price

const byScore = (a: Scored, b: Scored): number =>
  a.score - b.score || byPriceThenDuration(a, b) || a.date.localeCompare(b.date)

const bestOf = <T>(items: readonly T[], compare: (a: T, b: T) => number): T | null =>
  items.reduce<T | null>((best, item) => (best === null || compare(item, best) < 0 ? item : best), null)

const bestScored = (candidates: readonly Candidate[], ranges: Ranges): Candidate | null =>
  bestOf(
    candidates.map((candidate): Scored => ({ ...candidate, score: scoreOf(candidate, ranges) })),
    byScore,
  )

const fairestCandidate = (candidates: readonly Candidate[]): Candidate | null =>
  bestScored(candidates, rangesOf(candidates))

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
  const days = summaries
    .filter((summary) => summary.state === 'ok')
    .map((summary) => toCandidates(summary.flights, priceOf, summary.date))
  const dayWinners = days.flatMap((candidates) => fairestCandidate(candidates) ?? [])
  return bestScored(dayWinners, rangesOf(days.flat()))?.date ?? null
}
