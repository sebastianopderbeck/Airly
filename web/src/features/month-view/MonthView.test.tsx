import { useState } from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { DayResult, Flight, Leg, MonthResponse } from '../../api/types'
import { DEFAULT_FILTERS } from '../../domain/flightFilters'
import type { SearchState } from '../../domain/searchState'
import { deferred, jsonResponse, requestsTo, stubApi } from '../../test/apiStub'
import type { ApiRoutes, FetchMock } from '../../test/apiStub'
import { makeDay, makeFlight, makeFx, makeMonth } from '../../test/fixtures'
import MonthView from './MonthView'
import stageStyles from './PriceStage.module.css'
import useFx from './useFx'

interface HarnessProps {
  initial: SearchState
}

interface RenderedMonthView {
  fetchMock: FetchMock
  queryClient: QueryClient
}

const TODAY = new Date(2026, 10, 26)
const HOUR_MS = 3_600_000
const MARCH_KEY = ['month', 'BUE', 'MAD', '2027-03']

const leg = (code: string, name: string, from: string, to: string, departAt: string, arriveAt: string): Leg => ({
  airline: { code, name },
  flightNumber: '100',
  from,
  to,
  departAt,
  arriveAt,
})

const latamWithStop = makeFlight({ id: 'LA-2027-03-06', price: 520 })

const aerolineasDirect = makeFlight({
  id: 'AR-2027-03-09',
  price: 612,
  stops: 0,
  layovers: [],
  departure: { airport: 'EZE', country: 'AR', at: '2027-03-09T23:55:00' },
  arrival: { airport: 'MAD', country: 'ES', at: '2027-03-10T16:10:00' },
  legs: [leg('AR', 'Aerolíneas Argentinas', 'EZE', 'MAD', '2027-03-09T23:55:00', '2027-03-10T16:10:00')],
})

const flybondiRegional = makeFlight({
  id: 'FO-2027-03-12',
  price: 640,
  stops: 0,
  layovers: [],
  departure: { airport: 'EZE', country: 'AR', at: '2027-03-12T07:00:00' },
  arrival: { airport: 'GRU', country: 'BR', at: '2027-03-12T09:50:00' },
  legs: [leg('FO', 'Flybondi', 'EZE', 'GRU', '2027-03-12T07:00:00', '2027-03-12T09:50:00')],
})

const unknownAirline = makeFlight({
  id: 'ZZ-2027-03-12',
  price: 655,
  departure: { airport: 'EZE', country: 'AR', at: '2027-03-12T10:00:00' },
  arrival: { airport: 'MAD', country: 'ES', at: '2027-03-13T08:00:00' },
  legs: [
    leg('ZZ', 'Zeta Air', 'EZE', 'LIS', '2027-03-12T10:00:00', '2027-03-13T01:00:00'),
    leg('ZZ', 'Zeta Air', 'LIS', 'MAD', '2027-03-13T05:30:00', '2027-03-13T08:00:00'),
  ],
  layovers: [{ airport: 'LIS', durationMinutes: 270 }],
})

const americanBagDay = makeFlight({
  id: 'AA-2027-03-06',
  price: 520,
  legs: [leg('AA', 'American', 'EZE', 'MAD', '2027-03-06T06:10:00', '2027-03-07T06:30:00')],
})

const bagMonth = (): MonthResponse =>
  makeMonth({
    month: '2027-03',
    days: [marchDay(6, [americanBagDay], hoursAgo(1))],
  })

const hoursAgo = (hours: number): string => new Date(Date.now() - hours * HOUR_MS).toISOString()

const marchDay = (day: number, flights: Flight[], fetchedAt: string): DayResult =>
  makeDay({ date: `2027-03-${String(day).padStart(2, '0')}`, fetchedAt, flights })

const marchMonth = (fetchedAt: string = hoursAgo(2.5)): MonthResponse =>
  makeMonth({
    month: '2027-03',
    days: [
      marchDay(6, [latamWithStop], fetchedAt),
      marchDay(9, [aerolineasDirect], fetchedAt),
      marchDay(12, [flybondiRegional, unknownAirline], fetchedAt),
    ],
  })

const aprilMonth = (): MonthResponse =>
  makeMonth({
    month: '2027-04',
    days: [makeDay({ date: '2027-04-15', flights: [makeFlight({ id: 'LA-2027-04-15', price: 450 })] })],
  })

const pastNovember = (): MonthResponse =>
  makeMonth({
    month: '2026-11',
    days: Array.from({ length: 30 }, (_, index) =>
      makeDay({ date: `2026-11-${String(index + 1).padStart(2, '0')}`, status: 'past', fetchedAt: null, flights: [] }),
    ),
  })

const blockedReply = (): Response =>
  jsonResponse({ code: 'PROVIDER_BLOCKED', message: 'all days blocked and nothing cached' }, 503)

const searchState = (overrides: Partial<SearchState>): SearchState => ({
  from: 'BUE',
  to: 'MAD',
  month: '2027-03',
  filters: DEFAULT_FILTERS,
  view: 'calendar',
  currency: 'USD',
  day: null,
  ...overrides,
})

const Harness = ({ initial }: HarnessProps): React.JSX.Element => {
  const [state, setState] = useState(initial)
  const fx = useFx(true)
  const handleStateChange = (patch: Partial<SearchState>): void => setState((current) => ({ ...current, ...patch }))

  return (
    <MonthView
      state={state}
      searchOrigin={state.from}
      onStateChange={handleStateChange}
      onPickDestination={(to) => handleStateChange({ to, day: null })}
      rates={fx.rates}
      fxUpdatedAt={fx.updatedAt}
      today={TODAY}
    />
  )
}

const renderMonthView = (routes: ApiRoutes = {}, overrides: Partial<SearchState> = {}): RenderedMonthView => {
  const fetchMock = stubApi({
    month: () => jsonResponse(marchMonth()),
    fx: () => jsonResponse(makeFx()),
    ...routes,
  })
  const queryClient = new QueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <Harness initial={searchState(overrides)} />
    </QueryClientProvider>,
  )
  return { fetchMock, queryClient }
}

const replies = (...queue: Array<() => Response>): (() => Response) => {
  const pending = [...queue]
  return () => (pending.shift() ?? (() => jsonResponse(marchMonth())))()
}

describe('MonthView', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('selects cheapest day by default', async () => {
    renderMonthView()
    expect(await screen.findByRole('heading', { name: 'Sábado 6 de marzo' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('shows the flights of the day picked in the calendar', async () => {
    renderMonthView()
    await userEvent.click(await screen.findByRole('button', { name: 'Martes 9 de marzo, US$ 612' }))
    expect(await screen.findByRole('heading', { name: 'Martes 9 de marzo' })).toBeInTheDocument()
    expect(screen.getByText('Aerolíneas Argentinas')).toBeInTheDocument()
  })

  it('announces the search and its cheapest day in a live region', async () => {
    const lateMarch = deferred<Response>()
    renderMonthView({ month: () => lateMarch.promise })
    const region = screen.getByText('Buscando…')
    expect(region).toHaveAttribute('role', 'status')
    expect(region).toHaveAttribute('aria-live', 'polite')
    lateMarch.resolve(jsonResponse(marchMonth()))
    await waitFor(() =>
      expect(region).toHaveTextContent('Listo: el día más barato es Sábado 6 de marzo, US$ 520'),
    )
  })

  it('announces the day picked in the calendar', async () => {
    renderMonthView()
    const region = await screen.findByText('Listo: el día más barato es Sábado 6 de marzo, US$ 520')
    await userEvent.click(screen.getByRole('button', { name: 'Martes 9 de marzo, US$ 612' }))
    expect(region).toHaveTextContent('Martes 9 de marzo: 1 opción, desde US$ 612')
    await userEvent.click(screen.getByRole('button', { name: 'Viernes 12 de marzo, US$ 640' }))
    expect(region).toHaveTextContent('Viernes 12 de marzo: 2 opciones, desde US$ 640')
  })

  it('keeps the same live region while a blocked month is retried', async () => {
    renderMonthView({ month: replies(blockedReply) })
    expect(await screen.findByText('Google pidió verificación y bloqueó la búsqueda')).toBeInTheDocument()
    const region = screen.getByText('', { selector: 'p[aria-live="polite"]' })
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    await waitFor(() =>
      expect(region).toHaveTextContent('Listo: el día más barato es Sábado 6 de marzo, US$ 520'),
    )
  })

  it('toggling Directo recalculates without refetch', async () => {
    const { fetchMock } = renderMonthView()
    await screen.findByRole('heading', { name: 'Sábado 6 de marzo' })
    await userEvent.click(screen.getByRole('radio', { name: 'Directo' }))
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, sin vuelos con estos filtros' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Martes 9 de marzo' })).toBeInTheDocument()
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(1)
  })

  it('bag filter prices every flight with the generic estimate when its airline has no fee', async () => {
    const { fetchMock } = renderMonthView()
    expect(await screen.findByRole('button', { name: 'Viernes 12 de marzo, US$ 640' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: '🧳 Precio con valija' }))
    expect(await screen.findByRole('button', { name: 'Viernes 12 de marzo, US$ 678' })).toBeInTheDocument()
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(1)
  })

  it('prices the month with the bag', async () => {
    const { fetchMock } = renderMonthView({ month: () => jsonResponse(bagMonth()) })
    expect(
      await screen.findByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: '🧳 Precio con valija' }))
    expect(
      await screen.findByRole('button', { name: 'Sábado 6 de marzo, US$ 590, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Incluye valija (+US$ 70) · est.')).not.toBeInTheDocument()
    const bagIcon = screen.getByRole('img', {
      name: 'Incluye valija +US$ 70. Tarifa publicada por la aerolínea · est.',
    })
    act(() => bagIcon.focus())
    expect(screen.getByRole('tooltip')).toHaveTextContent('Incluye valija +US$ 70Tarifa publicada por la aerolínea · est.')
    expect(bagIcon).not.toHaveAttribute('aria-describedby')
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(1)
  })

  it('moves the fairest day mark when the bag filter reprices the month', async () => {
    const twoLegs = (code: string, name: string, day: number): Leg[] => [
      leg(code, name, 'EZE', 'GRU', `2027-03-${day}T06:00:00`, `2027-03-${day}T09:00:00`),
      leg(code, name, 'GRU', 'MAD', `2027-03-${day}T11:00:00`, `2027-03-${day}T20:00:00`),
    ]
    const fairMonth = makeMonth({
      month: '2027-03',
      days: [
        marchDay(
          6,
          [makeFlight({ id: 'AR-06', price: 500, durationMinutes: 1000, legs: twoLegs('AR', 'Aerolíneas', 6) })],
          hoursAgo(1),
        ),
        marchDay(
          9,
          [makeFlight({ id: 'ZZ-09', price: 520, durationMinutes: 1100, legs: twoLegs('ZZ', 'Zeta Air', 9) })],
          hoursAgo(1),
        ),
        marchDay(
          12,
          [makeFlight({ id: 'ZZ-12', price: 560, durationMinutes: 1200, legs: twoLegs('ZZ', 'Zeta Air', 12) })],
          hoursAgo(1),
        ),
      ],
    })
    renderMonthView({ month: () => jsonResponse(fairMonth) })
    expect(await screen.findByRole('button', { name: /^Sábado 6 de marzo.*, vuelo más justo del mes$/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /vuelo más justo del mes$/ })).toHaveLength(1)
    await userEvent.click(screen.getByRole('switch', { name: '🧳 Precio con valija' }))
    expect(await screen.findByRole('button', { name: /^Martes 9 de marzo.*, vuelo más justo del mes$/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /vuelo más justo del mes$/ })).toHaveLength(1)
  })

  it('keeps cells, axis, flag and summary on whole amounts when a fee has cents', async () => {
    const fractionalBagMonth = makeMonth({
      month: '2027-03',
      days: [marchDay(9, [aerolineasDirect], hoursAgo(1)), marchDay(12, [flybondiRegional], hoursAgo(1))],
    })
    renderMonthView(
      { month: () => jsonResponse(fractionalBagMonth) },
      { view: 'chart', filters: { ...DEFAULT_FILTERS, withBag: true } },
    )
    expect(
      await screen.findByRole('button', { name: 'Viernes 12 de marzo, US$ 678, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    const plot = document.querySelector(`.${stageStyles['plot'] ?? 'missing-plot'}`)
    const axisLabels = [...(plot?.querySelectorAll(`.${stageStyles['plot-label'] ?? 'missing-label'}`) ?? [])]
    expect(axisLabels.map((label) => label.textContent)).toEqual(['678', '695', '712'])
    expect(screen.getByText('★ US$ 678')).toBeInTheDocument()
    expect(screen.getByText('Mín US$ 678 · Promedio US$ 695 · Máx US$ 712')).toBeInTheDocument()
  })

  it('moves the cheapest-day star when the bag filter turns on', async () => {
    const aerolineasCheap = makeFlight({
      id: 'AR-2027-03-06',
      price: 520,
      stops: 0,
      layovers: [],
      legs: [leg('AR', 'Aerolíneas Argentinas', 'EZE', 'MAD', '2027-03-06T23:55:00', '2027-03-07T16:10:00')],
    })
    const latamDearer = makeFlight({ id: 'LA-2027-03-09', price: 560 })
    const starMonth = makeMonth({
      month: '2027-03',
      days: [marchDay(6, [aerolineasCheap], hoursAgo(1)), marchDay(9, [latamDearer], hoursAgo(1))],
    })
    renderMonthView({ month: () => jsonResponse(starMonth) })
    expect(
      await screen.findByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Martes 9 de marzo, US$ 560' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: '🧳 Precio con valija' }))
    expect(
      await screen.findByRole('button', { name: 'Martes 9 de marzo, US$ 595, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, US$ 620' })).toBeInTheDocument()
  })

  it('ARS converts with tarjeta and shows fx note', async () => {
    renderMonthView({}, { currency: 'ARS' })
    expect(
      await screen.findByRole('button', { name: 'Sábado 6 de marzo, $ 806.000, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    expect(within(screen.getByRole('list')).getByText('$ 806.000')).toBeInTheDocument()
    expect(
      screen.getByText('Cotización: dólar tarjeta $ 1.550 · oficial $ 1.190 (cabotaje) · 26/11 12:00'),
    ).toBeInTheDocument()
  })

  it('keeps dollars and hides the fx note while the quote is missing', async () => {
    renderMonthView({ fx: () => jsonResponse({ code: 'FX_UNAVAILABLE', message: 'down' }, 503) }, { currency: 'ARS' })
    expect(
      await screen.findByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/^Cotización:/)).not.toBeInTheDocument()
  })

  it('freshness note refreshes', async () => {
    const { fetchMock } = renderMonthView({
      month: (params) => jsonResponse(marchMonth(params.get('refresh') === 'true' ? hoursAgo(0) : hoursAgo(2.5))),
    })
    const refresh = await screen.findByRole('button', { name: 'Actualizar' })
    expect(refresh.parentElement).toHaveTextContent('Precios de hace 2 h · Actualizar')
    await userEvent.click(refresh)
    expect(await screen.findByText(/^Precios recién actualizados/)).toBeInTheDocument()
    const [first, refreshed] = requestsTo(fetchMock, '/api/month')
    expect(first?.searchParams.has('refresh')).toBe(false)
    expect(refreshed?.search).toBe('?origin=BUE&destination=MAD&month=2027-03&refresh=true')
  })

  it('warns that the prices are saved when the month comes back stale', async () => {
    renderMonthView({ month: () => jsonResponse({ ...marchMonth(), stale: true }) })
    expect(await screen.findByText('Google bloqueó la búsqueda; mostrando precios guardados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' })).toBeInTheDocument()
  })

  it('warns that the prices are saved when a refresh comes back stale', async () => {
    renderMonthView({
      month: (params) =>
        jsonResponse(params.get('refresh') === 'true' ? { ...marchMonth(), stale: true } : marchMonth()),
    })
    const refresh = await screen.findByRole('button', { name: 'Actualizar' })
    expect(screen.queryByText('Google bloqueó la búsqueda; mostrando precios guardados')).not.toBeInTheDocument()
    await userEvent.click(refresh)
    expect(await screen.findByText('Google bloqueó la búsqueda; mostrando precios guardados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled()
  })

  it('keeps the saved prices and warns when Google blocks a refresh', async () => {
    const { fetchMock, queryClient } = renderMonthView({
      month: (params) => (params.get('refresh') === 'true' ? blockedReply() : jsonResponse(marchMonth())),
    })
    const refresh = await screen.findByRole('button', { name: 'Actualizar' })
    const dataVersion = queryClient.getQueryState(MARCH_KEY)?.dataUpdatedAt
    await userEvent.click(refresh)
    expect(await screen.findByText('Google bloqueó la búsqueda; mostrando precios guardados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled()
    expect(queryClient.getQueryState(MARCH_KEY)?.dataUpdatedAt).toBe(dataVersion)
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(2)
  })

  it.each([
    ['a server error', (): Promise<Response> => Promise.resolve(jsonResponse({ message: 'boom' }, 502))],
    ['a network error', (): Promise<Response> => Promise.reject(new TypeError('Failed to fetch'))],
  ])('keeps the saved prices and says the refresh failed after %s', async (_, failedRefresh) => {
    const { fetchMock, queryClient } = renderMonthView({
      month: (params) => (params.get('refresh') === 'true' ? failedRefresh() : jsonResponse(marchMonth())),
    })
    const refresh = await screen.findByRole('button', { name: 'Actualizar' })
    const dataVersion = queryClient.getQueryState(MARCH_KEY)?.dataUpdatedAt
    await userEvent.click(refresh)
    expect(await screen.findByText('No se pudo actualizar; mostrando precios guardados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato, vuelo más justo del mes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Actualizar' }).parentElement).toHaveTextContent(
      'Precios de hace 2 h · Actualizar',
    )
    expect(queryClient.getQueryState(MARCH_KEY)?.dataUpdatedAt).toBe(dataVersion)
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(2)
  })

  it('drops the failed refresh notice when newer prices arrive another way', async () => {
    const { queryClient } = renderMonthView({
      month: (params) =>
        params.get('refresh') === 'true' ? jsonResponse({ message: 'boom' }, 502) : jsonResponse(marchMonth()),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actualizar' }))
    expect(await screen.findByText('No se pudo actualizar; mostrando precios guardados')).toBeInTheDocument()
    act(() => {
      queryClient.setQueryData(MARCH_KEY, marchMonth(hoursAgo(0)))
    })
    expect(await screen.findByText(/^Precios recién actualizados/)).toBeInTheDocument()
    expect(screen.queryByText('No se pudo actualizar; mostrando precios guardados')).not.toBeInTheDocument()
  })

  it('clears the failed refresh notice once a later refresh succeeds', async () => {
    const refreshes = replies(
      () => jsonResponse({ message: 'boom' }, 502),
      () => jsonResponse(marchMonth(hoursAgo(0))),
    )
    renderMonthView({
      month: (params) => (params.get('refresh') === 'true' ? refreshes() : jsonResponse(marchMonth())),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Actualizar' }))
    expect(await screen.findByText('No se pudo actualizar; mostrando precios guardados')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
    expect(await screen.findByText(/^Precios recién actualizados/)).toBeInTheDocument()
    expect(screen.queryByText('No se pudo actualizar; mostrando precios guardados')).not.toBeInTheDocument()
  })

  it('blocked shows message and retry', async () => {
    const { fetchMock } = renderMonthView({ month: replies(blockedReply) })
    expect(await screen.findByText('Google pidió verificación y bloqueó la búsqueda')).toBeInTheDocument()
    expect(screen.getByText('Esperá unos minutos y probá de nuevo.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Sábado 6 de marzo' })).toBeInTheDocument()
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(2)
  })

  it('shows a generic message with retry for any other failure', async () => {
    renderMonthView({ month: () => jsonResponse({ message: 'boom' }, 500) })
    expect(await screen.findByText('No pudimos traer los precios')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled()
  })

  it('shows the welcome and does not request the month without a destination', () => {
    const { fetchMock } = renderMonthView({}, { to: null })
    expect(screen.getByRole('heading', { name: '¿A dónde querés volar?' })).toBeInTheDocument()
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(0)
  })

  it('shows the welcome when the destination equals the origin', () => {
    const { fetchMock } = renderMonthView({}, { to: 'BUE' })
    expect(screen.getByRole('heading', { name: '¿A dónde querés volar?' })).toBeInTheDocument()
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(0)
  })

  it('only past days shows next-month hint', async () => {
    renderMonthView({ month: () => jsonResponse(pastNovember()) }, { month: '2026-11' })
    expect(
      await screen.findByText('No quedan días para consultar en este mes. Probá con el siguiente.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Jueves 26 de noviembre, día pasado' })).toBeDisabled()
    expect(screen.queryByText('Elegí un día del calendario')).not.toBeInTheDocument()
  })

  it('month switch never shows stale data', async () => {
    const lateMarch = deferred<Response>()
    const { fetchMock, queryClient } = renderMonthView({
      month: (params) => (params.get('month') === '2027-03' ? lateMarch.promise : jsonResponse(aprilMonth())),
    })
    expect(screen.getByText('Buscando en todos los proveedores…')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(await screen.findByRole('heading', { name: 'Jueves 15 de abril' })).toBeInTheDocument()

    lateMarch.resolve(jsonResponse({ ...marchMonth(), days: [marchDay(6, [makeFlight({ price: 99 })], hoursAgo(1))] }))
    await waitFor(() => expect(queryClient.getQueryState(MARCH_KEY)?.status).toBe('success'))

    expect(screen.getByRole('heading', { name: 'Abril 2027' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Jueves 15 de abril' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Jueves 15 de abril, US$ 450, el más barato, vuelo más justo del mes' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Precios de Marzo 2027' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /de marzo/ })).not.toBeInTheDocument()
    expect(screen.queryByText('US$ 99')).not.toBeInTheDocument()
    expect(requestsTo(fetchMock, '/api/month').map((url) => url.searchParams.get('month'))).toEqual([
      '2027-03',
      '2027-04',
    ])
  })
})
