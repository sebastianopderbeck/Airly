import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

const TODAY = new Date(2026, 10, 26)

describe('App', () => {
  const fetchMock = vi.fn(async () => new Response('[]', { status: 200 }))

  beforeEach(() => {
    window.history.replaceState(null, '', '/')
    document.documentElement.dataset.theme = 'light'
    localStorage.clear()
    fetchMock.mockClear()
    vi.stubGlobal('fetch', fetchMock)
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
    vi.unstubAllGlobals()
  })

  it('shows the empty state and does not request the month without a destination', () => {
    render(<App today={TODAY} />)
    expect(screen.getByText('Elegí un destino para ver el mes')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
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
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), 'Diciembre 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    const params = new URLSearchParams(window.location.search)
    expect(params.get('to')).toBe('MAD')
    expect(params.get('month')).toBe('2026-12')
    expect(window.history.length).toBe(lengthBefore + 1)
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
  })
})
