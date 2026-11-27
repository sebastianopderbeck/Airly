import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Flight } from '../../api/types'
import type { BagCost } from '../../domain/bagCost'
import type { BaggageStatus } from '../../domain/baggagePolicy'
import { bagIndicator } from '../../domain/bagIndicator'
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

const FEE_DETAIL = 'Tarifa publicada por la aerolínea · est.'

const OLD_LABELS = /^(Valija|Incluye valija|Sin valija).*· est\.( genérica)?$/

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
    expect(screen.getByText('3 opciones · más justo, más barato y más rápido primero')).toBeInTheDocument()
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(within(rows[0] as HTMLElement).getByText('US$ 520')).toBeInTheDocument()
  })

  it('orders the day by fairest, cheapest and fastest with a chip each', () => {
    const cheapA = makeFlight({ id: 'A', price: 500, durationMinutes: 1500, legs: [airline('AA', 'Alfa')] })
    const fairB = makeFlight({ id: 'B', price: 520, durationMinutes: 1200, legs: [airline('BB', 'Bravo')] })
    const fastC = makeFlight({ id: 'C', price: 700, durationMinutes: 900, legs: [airline('CC', 'Charlie')] })
    renderPanel({ summary: summaryOf([cheapA, fairB, fastC]) })
    const rows = screen.getAllByRole('listitem')
    expect(rows.map((row) => within(row).getByText(/Alfa|Bravo|Charlie/).textContent)).toEqual(['Bravo', 'Alfa', 'Charlie'])
    expect(within(rows[0] as HTMLElement).getByText('⚖ Más justo')).toBeInTheDocument()
    expect(within(rows[1] as HTMLElement).getByText('★ Más barato')).toBeInTheDocument()
    expect(within(rows[2] as HTMLElement).getByText('⚡ Más rápido')).toBeInTheDocument()
  })

  it('shows the three chips together on a day with a single flight', () => {
    renderPanel({ summary: summaryOf([makeFlight()]) })
    const chips = screen.getByText('⚖ Más justo').parentElement
    expect(chips).toHaveTextContent('⚖ Más justo★ Más barato⚡ Más rápido')
    expect(screen.getAllByText(/^(⚖|★|⚡) Más /)).toHaveLength(3)
  })

  it('shows no chip on a flight that is not highlighted', () => {
    const flights = [
      makeFlight({ id: 'A', price: 500, durationMinutes: 1500 }),
      makeFlight({ id: 'B', price: 520, durationMinutes: 1200 }),
      makeFlight({ id: 'C', price: 700, durationMinutes: 900 }),
      makeFlight({ id: 'D', price: 800, durationMinutes: 1600 }),
    ]
    renderPanel({ summary: summaryOf(flights) })
    const rows = screen.getAllByRole('listitem')
    expect(within(rows[3] as HTMLElement).queryByText(/Más /)).not.toBeInTheDocument()
  })

  it('orders with the price shown when the bag filter is on', () => {
    const american = makeFlight({ id: 'aa', price: 500, durationMinutes: 1000, legs: [airline('AA', 'American')] })
    const generic = makeFlight({ id: 'gg', price: 505, durationMinutes: 1000, legs: [airline('ZZ', 'Otra')] })
    renderPanel({ summary: summaryOf([american, generic]), withBag: true })
    const rows = screen.getAllByRole('listitem')
    expect(within(rows[0] as HTMLElement).getByText('Otra')).toBeInTheDocument()
    expect(within(rows[0] as HTMLElement).getByText('★ Más barato')).toBeInTheDocument()
  })

  it('renders airline, schedule line and price in a row', () => {
    renderPanel({ summary: summaryOf([makeFlight()]) })
    expect(screen.getByText('LATAM')).toBeInTheDocument()
    expect(screen.getByText('06:10 → 06:30 +1 · 19h 20m · 1 escala · GRU')).toBeInTheDocument()
    expect(screen.getByText('US$ 520')).toBeInTheDocument()
  })

  it('shows the bag as an icon named by cost and status', () => {
    const bag = (cost: BagCost, status: BaggageStatus) => bagIndicator(cost, status, false, null, 'intercontinental')
    const { rerender } = render(<FlightRow flight={makeFlight()} price="US$ 520" linkLabel="LATAM, US$ 520, abre Google Flights en otra pestaña" bag={bag({ kind: 'included' }, 'included')} />)
    expect(screen.getByRole('img', { name: 'Valija incluida. Según la tarifa de la aerolínea · est.' })).toBeInTheDocument()
    rerender(<FlightRow flight={makeFlight()} price="US$ 520" linkLabel="LATAM, US$ 520, abre Google Flights en otra pestaña" bag={bag({ kind: 'unknown' }, 'notIncluded')} />)
    expect(screen.getByRole('img', { name: 'Sin valija incluida. Costo de la valija sin dato · est.' })).toBeInTheDocument()
    rerender(<FlightRow flight={makeFlight()} price="US$ 520" linkLabel="LATAM, US$ 520, abre Google Flights en otra pestaña" bag={bag({ kind: 'unknown' }, 'unknown')} />)
    expect(screen.getByRole('img', { name: 'Valija: sin dato. No tenemos datos de esta aerolínea' })).toBeInTheDocument()
  })

  it('puts the bag icon beside the airline name', () => {
    renderPanel({ summary: summaryOf([makeFlight()]) })
    const airlineName = screen.getByText('LATAM')
    expect(airlineName.closest('div')).toContainElement(screen.getByRole('img', { name: /^Valija/ }))
  })

  it('drops the old text labels', () => {
    const american = makeFlight({ id: 'aa', legs: [airline('AA', 'American')] })
    const generic = makeFlight({ id: 'gg', legs: [airline('ZZ', 'Otra')] })
    renderPanel({ summary: summaryOf([american, generic]), withBag: true })
    expect(screen.queryByText(OLD_LABELS)).not.toBeInTheDocument()
    expect(screen.queryByText('Incluye valija (+US$ 70) · est.')).not.toBeInTheDocument()
  })

  it('shows the fee with the filter off and the total with it on', () => {
    const american = makeFlight({ id: 'aa', legs: [airline('AA', 'American')] })
    const { unmount } = render(
      <DayPanel summary={summaryOf([american])} withBag={false} currency="USD" rates={null} />,
    )
    expect(screen.getByRole('img', { name: `Valija +US$ 70. ${FEE_DETAIL}` })).toBeInTheDocument()
    expect(screen.getByText('US$ 520')).toBeInTheDocument()
    unmount()
    render(<DayPanel summary={summaryOf([american])} withBag currency="USD" rates={null} />)
    expect(screen.getByRole('img', { name: `Incluye valija +US$ 70. ${FEE_DETAIL}` })).toBeInTheDocument()
    expect(screen.getByText('US$ 590')).toBeInTheDocument()
  })

  it('shows the bag fee in pesos', () => {
    const american = makeFlight({ id: 'aa', legs: [airline('AA', 'American')] })
    renderPanel({ summary: summaryOf([american]), withBag: true, currency: 'ARS', rates: RATES })
    expect(screen.getByRole('img', { name: `Incluye valija +$ 108.500. ${FEE_DETAIL}` })).toBeInTheDocument()
    expect(screen.getByText('$ 914.500')).toBeInTheDocument()
  })

  it('shows the bag tooltip when the icon gets focus', async () => {
    const american = makeFlight({ id: 'aa', legs: [airline('AA', 'American')] })
    renderPanel({ summary: summaryOf([american]), withBag: true })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    const icon = screen.getByRole('img', { name: `Incluye valija +US$ 70. ${FEE_DETAIL}` })
    act(() => icon.focus())
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip).toHaveTextContent(`Incluye valija +US$ 70${FEE_DETAIL}`)
    expect(icon).not.toHaveAttribute('aria-describedby')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('explains the icons in a legend at the foot of the panel', () => {
    renderPanel()
    const legend = screen.getByText('estimado genérico').parentElement
    expect(legend).toHaveAttribute('aria-hidden', 'true')
    expect(legend).toHaveTextContent('incluidase sumaestimado genéricono incluidasin dato')
    expect(legend?.querySelectorAll('svg')).toHaveLength(5)
  })

  it('leaves the legend out when no flight is listed', () => {
    renderPanel({ summary: summaryOf([], 'none') })
    expect(screen.queryByText('estimado genérico')).not.toBeInTheDocument()
  })

  it('lists flights without bag data under their own heading when the filter is on', () => {
    const unlisted = makeFlight({ id: 'zz', price: 400, arrival: REGIONAL_ARRIVAL, legs: [airline('ZZ', 'Otra')] })
    const summary = { ...summaryOf([], 'none'), unpricedFlights: [unlisted] }
    renderPanel({ summary, withBag: true })
    expect(screen.getByText('No hay vuelos con estos filtros este día.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sin dato de valija' })).toBeInTheDocument()
    const [row] = screen.getAllByRole('listitem')
    expect(within(row as HTMLElement).getByText('US$ 400')).toBeInTheDocument()
    expect(
      within(row as HTMLElement).getByRole('img', { name: 'Valija: sin dato. No tenemos datos de esta aerolínea' }),
    ).toBeInTheDocument()
    expect(screen.getByText('estimado genérico')).toBeInTheDocument()
    expect(
      within(row as HTMLElement).getByRole('link', { name: 'Otra, US$ 400, abre Google Flights en otra pestaña' }),
    ).toBeInTheDocument()
  })

  it('shows an unpriced flight known not to include the bag with the red icon', () => {
    const flybondi = makeFlight({ id: 'fo', price: 400, arrival: REGIONAL_ARRIVAL, legs: [airline('FO', 'Flybondi')] })
    renderPanel({ summary: { ...summaryOf([], 'none'), unpricedFlights: [flybondi] }, withBag: true })
    const [row] = screen.getAllByRole('listitem')
    expect(
      within(row as HTMLElement).getByRole('img', { name: 'Sin valija incluida. Costo de la valija sin dato · est.' }),
    ).toBeInTheDocument()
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
    const flybondi = makeFlight({ id: 'fo', arrival: REGIONAL_ARRIVAL, legs: [airline('FO', 'Flybondi')] })
    const generic = makeFlight({ id: 'gg', legs: [airline('ZZ', 'Otra')] })
    renderPanel({ summary: summaryOf([flybondi, generic]) })
    expect(
      screen.getByRole('img', { name: 'Valija ~+US$ 38. Estimado genérico para vuelos regionales' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Valija ~+US$ 60. Estimado genérico para vuelos intercontinentales' }),
    ).toBeInTheDocument()
  })

  it('flags self transfer', () => {
    renderPanel({ summary: summaryOf([makeFlight({ selfTransfer: true })]) })
    expect(screen.getByText('Autotransferencia')).toBeInTheDocument()
  })

  it('links to the booking page safely', () => {
    renderPanel({ summary: summaryOf([makeFlight()]) })
    const link = screen.getByRole('link', { name: 'LATAM, US$ 520, abre Google Flights en otra pestaña' })
    expect(link).toHaveAttribute('href', makeFlight().bookingUrl)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('has no "Ver ofertas" button', () => {
    renderPanel({ summary: summaryOf([makeFlight()]) })
    expect(screen.queryByText(/Ver ofertas/)).not.toBeInTheDocument()
  })

  it('keeps the bag icon outside the row link, focusable on its own with its tooltip', async () => {
    const user = userEvent.setup()
    renderPanel({ summary: summaryOf([makeFlight()]) })
    const link = screen.getByRole('link', { name: 'LATAM, US$ 520, abre Google Flights en otra pestaña' })
    const icon = screen.getByRole('img', { name: /^Valija/ })
    expect(link).not.toContainElement(icon)
    await user.tab()
    expect(link).toHaveFocus()
    await user.tab()
    expect(icon).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toBeInTheDocument()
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
