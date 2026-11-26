import {
  baggageBadge,
  dayPanelKind,
  hiddenFlightCount,
  INITIAL_VISIBLE_FLIGHTS,
  optionsCount,
  optionsSubtitle,
  visibleFlights,
} from './dayPanel'
import type { DaySummary } from './monthPrices'

const summary = (state: DaySummary['state']): DaySummary => ({ date: '2027-03-06', state, minPrice: null, flights: [] })

describe('dayPanel', () => {
  it('shows ten flights before expanding', () => {
    expect(INITIAL_VISIBLE_FLIGHTS).toBe(10)
  })

  it('limits visible flights until expanded', () => {
    const flights = Array.from({ length: 13 }, (_, index) => index)
    expect(visibleFlights(flights, false)).toHaveLength(10)
    expect(visibleFlights(flights, true)).toHaveLength(13)
  })

  it('counts the flights hidden behind the show more button', () => {
    expect(hiddenFlightCount(13, false)).toBe(3)
    expect(hiddenFlightCount(13, true)).toBe(0)
    expect(hiddenFlightCount(4, false)).toBe(0)
  })

  it('pluralizes the options count', () => {
    expect(optionsCount(3)).toBe('3 opciones')
    expect(optionsCount(1)).toBe('1 opción')
  })

  it('pluralizes the options subtitle', () => {
    expect(optionsSubtitle(3)).toBe('3 opciones · más barato primero')
    expect(optionsSubtitle(1)).toBe('1 opción · más barato primero')
  })

  it('maps each baggage status to a badge', () => {
    expect(baggageBadge('included')).toEqual({ tone: 'positive', label: 'Valija incluida · est.' })
    expect(baggageBadge('notIncluded')).toEqual({ tone: 'negative', label: 'Sin valija · est.' })
    expect(baggageBadge('unknown')).toEqual({ tone: 'neutral', label: 'Valija: sin dato · est.' })
  })

  it('classifies what the panel should render', () => {
    expect(dayPanelKind(null)).toBe('idle')
    expect(dayPanelKind(summary('past'))).toBe('idle')
    expect(dayPanelKind(summary('none'))).toBe('none')
    expect(dayPanelKind(summary('error'))).toBe('error')
    expect(dayPanelKind(summary('ok'))).toBe('flights')
  })
})
