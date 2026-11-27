import { makeFlight } from '../test/fixtures'
import { dayAnnouncement, liveAnnouncement, SEARCHING_ANNOUNCEMENT, searchAnnouncement } from './announcement'
import type { DaySummary } from './monthPrices'

const priced = (date: string, minPrice: number, flightsCount: number): DaySummary => ({
  date,
  state: 'ok',
  minPrice,
  flights: Array.from({ length: flightsCount }, (_, index) => makeFlight({ id: `${date}-${index}` })),
  unpricedFlights: [],
})

const empty = (date: string, state: DaySummary['state']): DaySummary => ({ date, state, minPrice: null, flights: [], unpricedFlights: [] })

const saturday = priced('2027-03-06', 520, 1)
const tuesday = priced('2027-03-09', 612, 3)

describe('searchAnnouncement', () => {
  it('says it is searching while the month loads', () => {
    expect(searchAnnouncement({ isSearching: true, cheapest: null, currency: 'USD' })).toBe('Buscando…')
    expect(SEARCHING_ANNOUNCEMENT).toBe('Buscando…')
  })

  it('names the cheapest day and its price once the month is ready', () => {
    expect(searchAnnouncement({ isSearching: false, cheapest: saturday, currency: 'USD' })).toBe(
      'Listo: el día más barato es Sábado 6 de marzo, US$ 520',
    )
  })

  it('formats the price in the shown currency', () => {
    expect(searchAnnouncement({ isSearching: false, cheapest: priced('2027-03-06', 806000, 1), currency: 'ARS' })).toBe(
      'Listo: el día más barato es Sábado 6 de marzo, $ 806.000',
    )
  })

  it('stays silent when there is nothing to announce', () => {
    expect(searchAnnouncement({ isSearching: false, cheapest: null, currency: 'USD' })).toBeNull()
  })
})

describe('dayAnnouncement', () => {
  it('counts the options and gives the lowest price of the day', () => {
    expect(dayAnnouncement(tuesday, 'USD')).toBe('Martes 9 de marzo: 3 opciones, desde US$ 612')
    expect(dayAnnouncement(saturday, 'USD')).toBe('Sábado 6 de marzo: 1 opción, desde US$ 520')
  })

  it('explains days without flights or that failed', () => {
    expect(dayAnnouncement(empty('2027-03-07', 'none'), 'USD')).toBe(
      'Domingo 7 de marzo: no hay vuelos con estos filtros',
    )
    expect(dayAnnouncement(empty('2027-03-08', 'error'), 'USD')).toBe('Lunes 8 de marzo: no se pudo consultar')
  })

  it('stays silent for past or missing days', () => {
    expect(dayAnnouncement(empty('2027-03-01', 'past'), 'USD')).toBeNull()
    expect(dayAnnouncement(null, 'USD')).toBeNull()
  })
})

describe('liveAnnouncement', () => {
  it('announces the search result while no day was chosen', () => {
    expect(liveAnnouncement({ isSearching: false, cheapest: saturday, chosenDay: null, currency: 'USD' })).toBe(
      'Listo: el día más barato es Sábado 6 de marzo, US$ 520',
    )
  })

  it('announces the chosen day once the month is ready', () => {
    expect(liveAnnouncement({ isSearching: false, cheapest: saturday, chosenDay: tuesday, currency: 'USD' })).toBe(
      'Martes 9 de marzo: 3 opciones, desde US$ 612',
    )
  })

  it('announces the search while loading even with a chosen day', () => {
    expect(liveAnnouncement({ isSearching: true, cheapest: null, chosenDay: tuesday, currency: 'USD' })).toBe(
      'Buscando…',
    )
  })
})
