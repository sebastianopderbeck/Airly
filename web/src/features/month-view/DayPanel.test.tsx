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

const renderPanel = (overrides: Partial<DayPanelProps> = {}) =>
  render(<DayPanel summary={summaryOf(flightsOf(3))} toPrice={(flight) => flight.price} currency="USD" {...overrides} />)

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
    const toFee = () => 70
    const { unmount } = render(
      <DayPanel summary={summaryOf([american])} toPrice={() => 520} toFee={toFee} withBag={false} currency="USD" />,
    )
    expect(screen.getByText('Valija +US$ 70 · est.')).toBeInTheDocument()
    unmount()
    render(<DayPanel summary={summaryOf([american])} toPrice={() => 590} toFee={toFee} withBag currency="USD" />)
    expect(screen.getByText('Incluye valija (+US$ 70) · est.')).toBeInTheDocument()
    expect(screen.getByText('US$ 590')).toBeInTheDocument()
  })

  it('estimates baggage per flight from its airlines', () => {
    const iberia = makeFlight({ id: 'ib', legs: [airline('IB', 'Iberia')] })
    const unlisted = makeFlight({ id: 'zz', legs: [airline('ZZ', 'Otra')] })
    renderPanel({ summary: summaryOf([iberia, unlisted]) })
    expect(screen.getByText('Sin valija · est.')).toBeInTheDocument()
    expect(screen.getByText('Valija: sin dato · est.')).toBeInTheDocument()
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

  it('prices rows with the injected function', () => {
    renderPanel({ summary: summaryOf([makeFlight()]), toPrice: () => 800_000, currency: 'ARS' })
    expect(screen.getByText('$ 800.000')).toBeInTheDocument()
  })
})
