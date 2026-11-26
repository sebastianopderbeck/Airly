import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Flight } from '../../api/types'
import type { BagCost } from '../../domain/bagCost'
import type { BaggageStatus } from '../../domain/baggagePolicy'
import { baggageBadge } from '../../domain/dayPanel'
import type { DaySummary } from '../../domain/monthPrices'
import { makeFlight } from '../../test/fixtures'
import DayPanel from './DayPanel'
import type { DayPanelProps } from './DayPanel'
import FlightRow from './FlightRow'

const DATE = '2027-03-06'

const summaryOf = (flights: Flight[], state: DaySummary['state'] = 'ok'): DaySummary => ({
  date: DATE,
  state,
  minPrice: flights[0]?.price ?? null,
  flights,
  unpricedFlights: [],
})

const flightsOf = (count: number): Flight[] =>
  Array.from({ length: count }, (_, index) => makeFlight({ id: `F${index}`, price: 520 + index * 10 }))

const REGIONAL_ARRIVAL = { airport: 'GRU', country: 'BR', at: '2027-03-06T09:00:00' }

const RATES = { tarjeta: 1550, oficial: 1190 }

const renderPanel = (overrides: Partial<DayPanelProps> = {}) =>
  render(<DayPanel summary={summaryOf(flightsOf(3))} withBag={false} currency="USD" rates={null} {...overrides} />)

const airline = (code: string, name: string): Flight['legs'][number] => ({
  airline: { code, name },
  flightNumber: '1',
  from: 'EZE',
  to: 'MAD',
  departAt: '2027-03-06T06:10:00',
  arriveAt: '2027-03-07T06:30:00',
})

describe('DayPanel', () => {
  it('shows the day title, subtitle and the cheapest flight first', () => {
    renderPanel()
    expect(screen.getByText('Sábado 6 de marzo')).toBeInTheDocument()
    expect(screen.getByText('3 opciones · más barato primero')).toBeInTheDocument()
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(within(rows[0] as HTMLElement).getByText('US$ 520')).toBeInTheDocument()
  })

  it('renders airline, schedule line and price in a row', () => {
    renderPanel({ summary: summaryOf([makeFlight()]) })
    expect(screen.getByText('LATAM')).toBeInTheDocument()
    expect(screen.getByText('06:10 → 06:30 +1 · 19h 20m · 1 escala · GRU')).toBeInTheDocument()
    expect(screen.getByText('US$ 520')).toBeInTheDocument()
  })

  it('badges baggage by cost and status', () => {
    const badge = (cost: BagCost, status: BaggageStatus, withBag = false, feeLabel: string | null = null) =>
      baggageBadge(cost, status, withBag, feeLabel)
    const { rerender } = render(<FlightRow flight={makeFlight()} price="US$ 520" badge={badge({ kind: 'included' }, 'included')} />)
    expect(screen.getByText('Valija incluida · est.')).toBeInTheDocument()
    rerender(<FlightRow flight={makeFlight()} price="US$ 520" badge={badge({ kind: 'unknown' }, 'notIncluded')} />)
    expect(screen.getByText('Sin valija · est.')).toBeInTheDocument()
    rerender(<FlightRow flight={makeFlight()} price="US$ 520" badge={badge({ kind: 'unknown' }, 'unknown')} />)
    expect(screen.getByText('Valija: sin dato · est.')).toBeInTheDocument()
  })

  it('shows the fee with the filter off and the total with it on', () => {
    const american = makeFlight({ id: 'aa', legs: [airline('AA', 'American')] })
    const { unmount } = render(
      <DayPanel summary={summaryOf([american])} withBag={false} currency="USD" rates={null} />,
    )
    expect(screen.getByText('Valija +US$ 70 · est.')).toBeInTheDocument()
    expect(screen.getByText('US$ 520')).toBeInTheDocument()
    unmount()
    render(<DayPanel summary={summaryOf([american])} withBag currency="USD" rates={null} />)
    expect(screen.getByText('Incluye valija (+US$ 70) · est.')).toBeInTheDocument()
    expect(screen.getByText('US$ 590')).toBeInTheDocument()
  })

  it('shows the bag fee in pesos', () => {
    const american = makeFlight({ id: 'aa', legs: [airline('AA', 'American')] })
    renderPanel({ summary: summaryOf([american]), withBag: true, currency: 'ARS', rates: RATES })
    expect(screen.getByText('Incluye valija (+$ 108.500) · est.')).toBeInTheDocument()
    expect(screen.getByText('$ 914.500')).toBeInTheDocument()
  })

  it('lists flights without bag data under their own heading when the filter is on', () => {
    const unlisted = makeFlight({ id: 'zz', price: 400, arrival: REGIONAL_ARRIVAL, legs: [airline('ZZ', 'Otra')] })
    const summary = { ...summaryOf([], 'none'), unpricedFlights: [unlisted] }
    renderPanel({ summary, withBag: true })
    expect(screen.getByText('No hay vuelos con estos filtros este día.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sin dato de valija' })).toBeInTheDocument()
    const [row] = screen.getAllByRole('listitem')
    expect(within(row as HTMLElement).getByText('US$ 400')).toBeInTheDocument()
    expect(within(row as HTMLElement).getByText('Valija: sin dato · est.')).toBeInTheDocument()
    expect(within(row as HTMLElement).getByRole('link', { name: 'Ver ofertas ↗' })).toBeInTheDocument()
  })

  it('shows the unpriced section below the priced flights', () => {
    const american = makeFlight({ id: 'aa', legs: [airline('AA', 'American')] })
    const unlisted = makeFlight({ id: 'zz', price: 400, arrival: REGIONAL_ARRIVAL, legs: [airline('ZZ', 'Otra')] })
    const summary = { ...summaryOf([american]), unpricedFlights: [unlisted] }
    renderPanel({ summary, withBag: true })
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Sin dato de valija' })).toBeInTheDocument()
  })

  it('hides the unpriced section with the filter off', () => {
    const unlisted = makeFlight({ id: 'zz', arrival: REGIONAL_ARRIVAL, legs: [airline('ZZ', 'Otra')] })
    renderPanel({ summary: { ...summaryOf([makeFlight()]), unpricedFlights: [unlisted] } })
    expect(screen.queryByRole('heading', { name: 'Sin dato de valija' })).not.toBeInTheDocument()
  })

  it('estimates baggage per flight from its airlines', () => {
    const iberia = makeFlight({ id: 'ib', arrival: REGIONAL_ARRIVAL, legs: [airline('FO', 'Flybondi')] })
    const unlisted = makeFlight({ id: 'zz', arrival: REGIONAL_ARRIVAL, legs: [airline('ZZ', 'Otra')] })
    const generic = makeFlight({ id: 'gg', legs: [airline('ZZ', 'Otra')] })
    renderPanel({ summary: summaryOf([iberia, unlisted, generic]) })
    expect(screen.getByText('Sin valija · est.')).toBeInTheDocument()
    expect(screen.getByText('Valija: sin dato · est.')).toBeInTheDocument()
    expect(screen.getByText('Valija ~US$ 65 · est. genérica')).toBeInTheDocument()
  })

  it('flags self transfer', () => {
    renderPanel({ summary: summaryOf([makeFlight({ selfTransfer: true })]) })
    expect(screen.getByText('Autotransferencia')).toBeInTheDocument()
  })

  it('links to the booking page safely', () => {
    renderPanel({ summary: summaryOf([makeFlight()]) })
    const link = screen.getByRole('link', { name: 'Ver ofertas ↗' })
    expect(link).toHaveAttribute('href', makeFlight().bookingUrl)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('explains an empty day', () => {
    renderPanel({ summary: summaryOf([], 'none') })
    expect(screen.getByText('No hay vuelos con estos filtros este día.')).toBeInTheDocument()
    expect(screen.getByText('Probá con otro día o sacá un filtro.')).toBeInTheDocument()
  })

  it('explains a failed day', () => {
    renderPanel({ summary: summaryOf([], 'error') })
    expect(screen.getByText('No se pudo consultar este día.')).toBeInTheDocument()
  })

  it('asks to pick a day when nothing is selected', () => {
    renderPanel({ summary: null })
    expect(screen.getByText('Elegí un día del calendario')).toBeInTheDocument()
  })

  it('shows ten flights and reveals the rest on demand', async () => {
    renderPanel({ summary: summaryOf(flightsOf(13)) })
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
    await userEvent.click(screen.getByRole('button', { name: 'Ver más (3)' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(13)
    expect(screen.queryByRole('button', { name: /Ver más/ })).not.toBeInTheDocument()
  })
})
