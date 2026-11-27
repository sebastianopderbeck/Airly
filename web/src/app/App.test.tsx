import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MonthResponse, Place } from '../api/types'
import { jsonResponse, requestsTo, stubApi } from '../test/apiStub'
import type { ApiRoutes, FetchMock } from '../test/apiStub'
import { makeDay, makeFlight, makeFx, makeMonth } from '../test/fixtures'
import App from './App'

const TODAY = new Date(2026, 10, 26)
const FX_RETRY_WINDOW_MS = 10_000

const madrid: Place = { type: 'airport', code: 'MAD', name: 'Madrid Barajas', airports: ['MAD'], country: 'ES' }
const lisbon: Place = { type: 'city', code: 'LIS', name: 'Lisboa', airports: ['LIS'], country: 'PT' }
const PLACES: ReadonlyMap<string, Place> = new Map([
  ['MAD', madrid],
  ['LIS', lisbon],
])

const monthFor = (params: URLSearchParams): MonthResponse =>
  makeMonth({
    month: params.get('month') ?? '',
    destination: PLACES.get(params.get('destination') ?? '') ?? madrid,
    days: [],
  })

const marchWithTwoDays = (): MonthResponse =>
  makeMonth({
    days: [
      makeDay(),
      makeDay({ date: '2027-03-09', flights: [makeFlight({ id: 'LA-2027-03-09', price: 612 })] }),
    ],
  })

const stubRoutes = (overrides: ApiRoutes = {}): FetchMock =>
  stubApi({
    month: (params) => jsonResponse(monthFor(params)),
    fx: () => jsonResponse(makeFx()),
    places: () => jsonResponse([lisbon]),
    ...overrides,
  })

const waitForResolvedOrigin = async (): Promise<void> => {
  await screen.findByDisplayValue('Buenos Aires · BUE')
}

describe('App', () => {
  let fetchMock: FetchMock

  beforeEach(() => {
    window.history.replaceState(null, '', '/')
    document.documentElement.dataset.theme = 'light'
    localStorage.clear()
    fetchMock = stubRoutes()
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows the welcome and does not request the month without a destination', () => {
    render(<App today={TODAY} />)
    expect(screen.getByRole('heading', { name: '¿A dónde querés volar?' })).toBeInTheDocument()
    expect(requestsTo(fetchMock, '/api/month')).toHaveLength(0)
  })

  it('searches the suggested destination on chip click, adding one history entry', async () => {
    const lengthBefore = window.history.length
    render(<App today={TODAY} />)
    await userEvent.click(screen.getByRole('button', { name: 'Miami MIA' }))
    const params = new URLSearchParams(window.location.search)
    expect(params.get('to')).toBe('MIA')
    expect(params.get('from')).toBe('BUE')
    expect(window.history.length).toBe(lengthBefore + 1)
    await waitFor(() => expect(requestsTo(fetchMock, '/api/month')).toHaveLength(1))
    expect(requestsTo(fetchMock, '/api/month')[0]?.searchParams.get('destination')).toBe('MIA')
  })

  it('searches a welcome pick with the month chosen but not submitted in the form', async () => {
    const lengthBefore = window.history.length
    render(<App today={TODAY} />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), 'Diciembre 2026')
    expect(window.history.length).toBe(lengthBefore)
    await userEvent.click(screen.getByRole('button', { name: 'Miami MIA' }))
    const params = new URLSearchParams(window.location.search)
    expect(params.get('to')).toBe('MIA')
    expect(params.get('month')).toBe('2026-12')
    expect(window.history.length).toBe(lengthBefore + 1)
    await waitFor(() => expect(requestsTo(fetchMock, '/api/month')).toHaveLength(1))
    const [request] = requestsTo(fetchMock, '/api/month')
    expect(request?.searchParams.get('destination')).toBe('MIA')
    expect(request?.searchParams.get('month')).toBe('2026-12')
  })

  it('searches a welcome pick from the origin chosen but not submitted in the form', async () => {
    render(<App today={TODAY} />)
    await userEvent.clear(screen.getByRole('combobox', { name: 'Origen' }))
    await userEvent.type(screen.getByRole('combobox', { name: 'Origen' }), 'lis')
    await userEvent.click(await screen.findByRole('option', { name: 'Lisboa · LIS' }))
    await userEvent.click(screen.getByRole('button', { name: 'Miami MIA' }))
    const params = new URLSearchParams(window.location.search)
    expect(params.get('from')).toBe('LIS')
    expect(params.get('to')).toBe('MIA')
    await waitFor(() => expect(requestsTo(fetchMock, '/api/month')).toHaveLength(1))
    expect(requestsTo(fetchMock, '/api/month')[0]?.searchParams.get('origin')).toBe('LIS')
  })

  it('leaves out of the welcome chips the origin chosen in the form', async () => {
    stubRoutes({ places: () => jsonResponse([madrid]) })
    render(<App today={TODAY} />)
    expect(screen.getByRole('button', { name: 'Madrid MAD' })).toBeInTheDocument()
    await userEvent.clear(screen.getByRole('combobox', { name: 'Origen' }))
    await userEvent.type(screen.getByRole('combobox', { name: 'Origen' }), 'mad')
    await userEvent.click(await screen.findByRole('option', { name: 'Madrid Barajas · MAD' }))
    expect(screen.queryByRole('button', { name: 'Madrid MAD' })).not.toBeInTheDocument()
  })

  it('switches the theme with the toggle', async () => {
    render(<App today={TODAY} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar a modo oscuro' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('writes the view to the URL without adding a history entry', async () => {
    const lengthBefore = window.history.length
    render(<App today={TODAY} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Gráfico' }))
    expect(new URLSearchParams(window.location.search).get('view')).toBe('chart')
    expect(window.history.length).toBe(lengthBefore)
  })

  it('writes the currency to the URL', async () => {
    render(<App today={TODAY} />)
    await userEvent.click(screen.getByRole('radio', { name: '$' }))
    expect(new URLSearchParams(window.location.search).get('cur')).toBe('ARS')
  })

  it('submitting a search pushes a history entry with from, to and month', async () => {
    window.history.replaceState(null, '', '/?to=MAD')
    const lengthBefore = window.history.length
    render(<App today={TODAY} />)
    await waitForResolvedOrigin()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), 'Diciembre 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    const params = new URLSearchParams(window.location.search)
    expect(params.get('to')).toBe('MAD')
    expect(params.get('month')).toBe('2026-12')
    expect(window.history.length).toBe(lengthBefore + 1)
    await waitForResolvedOrigin()
  })

  it('restores the search state on popstate', async () => {
    window.history.replaceState(null, '', '/?to=MAD&month=2026-12')
    render(<App today={TODAY} />)
    expect(screen.getByRole('combobox', { name: 'Mes' })).toHaveValue('2026-12')
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('MAD')
    act(() => {
      window.history.replaceState(null, '', '/?to=LIS&month=2027-01')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(screen.getByRole('combobox', { name: 'Mes' })).toHaveValue('2027-01')
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('LIS')
    expect(await screen.findByDisplayValue('Lisboa · LIS')).toBeInTheDocument()
  })

  it('feeds the search bar with the places of the month', async () => {
    window.history.replaceState(null, '', '/?to=MAD&month=2027-03')
    render(<App today={TODAY} />)
    expect(screen.getByRole('combobox', { name: 'Origen' })).toHaveValue('BUE')
    await waitForResolvedOrigin()
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('Madrid Barajas · MAD')
  })

  it('disables Buscar while the month loads', async () => {
    window.history.replaceState(null, '', '/?to=MAD&month=2027-03')
    render(<App today={TODAY} />)
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled()
    await waitForResolvedOrigin()
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeEnabled()
  })

  it('selecting a day writes it to the URL without adding a history entry', async () => {
    stubRoutes({ month: () => jsonResponse(marchWithTwoDays()) })
    window.history.replaceState(null, '', '/?to=MAD&month=2027-03')
    const lengthBefore = window.history.length
    render(<App today={TODAY} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Martes 9 de marzo, US$ 612' }))
    expect(new URLSearchParams(window.location.search).get('day')).toBe('2027-03-09')
    expect(window.history.length).toBe(lengthBefore)
    expect(await screen.findByRole('heading', { name: 'Martes 9 de marzo' })).toBeInTheDocument()
  })

  it('a new search drops the picked day so the cheapest one is selected again', async () => {
    window.history.replaceState(null, '', '/?to=MAD&month=2027-03&day=2027-03-09')
    render(<App today={TODAY} />)
    await waitForResolvedOrigin()
    await userEvent.clear(screen.getByRole('combobox', { name: 'Destino' }))
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'lis')
    await userEvent.click(await screen.findByRole('option', { name: 'Lisboa · LIS' }))
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    const params = new URLSearchParams(window.location.search)
    expect(params.get('to')).toBe('LIS')
    expect(params.has('day')).toBe(false)
    expect(await screen.findByDisplayValue('Lisboa · LIS')).toBeInTheDocument()
  })

  it('pesos convert the month with the tarjeta rate', async () => {
    stubRoutes({ month: () => jsonResponse(makeMonth()) })
    window.history.replaceState(null, '', '/?to=MAD&month=2027-03&cur=ARS')
    render(<App today={TODAY} />)
    expect(
      await screen.findByRole('button', { name: 'Sábado 6 de marzo, $ 806.000, el más barato, vuelo más justo del mes' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '$' })).toHaveAttribute('aria-checked', 'true')
  })

  it('fx unavailable disables pesos after retrying', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const failingFetch = stubRoutes({ fx: () => jsonResponse({ code: 'FX_UNAVAILABLE', message: 'down' }, 503) })
    window.history.replaceState(null, '', '/?to=MAD&month=2027-03&cur=ARS')
    render(<App today={TODAY} />)
    expect(screen.getByRole('radio', { name: '$' })).toBeEnabled()
    await act(() => vi.advanceTimersByTimeAsync(FX_RETRY_WINDOW_MS))
    await waitFor(() => expect(screen.getByRole('radio', { name: '$' })).toBeDisabled())
    expect(screen.getByRole('radio', { name: '$' })).toHaveAttribute(
      'title',
      'No pudimos obtener la cotización del dólar',
    )
    expect(screen.getByRole('radio', { name: 'US$' })).toHaveAttribute('aria-checked', 'true')
    expect(requestsTo(failingFetch, '/api/fx/usd-ars')).toHaveLength(3)
    await waitForResolvedOrigin()
  })
})
