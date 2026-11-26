import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Place } from '../../api/types'
import AppProviders from '../../app/providers'
import SearchBar from './SearchBar'

const TODAY = new Date(2026, 10, 26)

const madrid: Place = { type: 'city', code: 'MAD', name: 'Madrid', airports: ['MAD'], country: 'ES' }
const buenosAires: Place = { type: 'city', code: 'BUE', name: 'Buenos Aires', airports: ['EZE', 'AEP'], country: 'AR' }
const barajas: Place = { type: 'airport', code: 'MAD', name: 'Madrid Barajas', airports: ['MAD'], country: 'ES' }

type SearchBarProps = React.ComponentProps<typeof SearchBar>

const barProps = (overrides: Partial<SearchBarProps> = {}): SearchBarProps => ({
  from: null,
  to: null,
  fromCode: 'BUE',
  toCode: null,
  month: '2026-11',
  today: TODAY,
  isSearching: false,
  onSubmit: vi.fn(),
  ...overrides,
})

const renderBar = (overrides: Partial<React.ComponentProps<typeof SearchBar>> = {}) => {
  const onSubmit = vi.fn()
  render(
    <AppProviders>
      <SearchBar
        from={null}
        to={null}
        fromCode="BUE"
        toCode={null}
        month="2026-11"
        today={TODAY}
        isSearching={false}
        onSubmit={onSubmit}
        {...overrides}
      />
    </AppProviders>,
  )
  return onSubmit
}

describe('SearchBar', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify([madrid]), { status: 200 })),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('submits the typed destination once Buscar is clicked', async () => {
    const onSubmit = renderBar()
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'mad')
    await userEvent.click(await screen.findByRole('option', { name: 'Madrid · MAD' }))
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(onSubmit).toHaveBeenCalledWith({ from: 'BUE', to: 'MAD', month: '2026-11' })
  })

  it('does not submit before Buscar is clicked', async () => {
    const onSubmit = renderBar()
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'mad')
    await userEvent.click(await screen.findByRole('option', { name: 'Madrid · MAD' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('disables Buscar when there is no destination', () => {
    renderBar()
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled()
  })

  it('disables Buscar when the destination equals the origin', () => {
    renderBar({ toCode: 'BUE' })
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled()
  })

  it('lists the allowed months and submits the chosen one', async () => {
    const onSubmit = renderBar({ toCode: 'MAD' })
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), 'Diciembre 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(onSubmit).toHaveBeenCalledWith({ from: 'BUE', to: 'MAD', month: '2026-12' })
  })

  it('shows the code as fallback when there is no place object', () => {
    renderBar({ toCode: 'MAD' })
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('MAD')
  })

  it('shows the places once they are resolved', () => {
    const { rerender } = render(
      <AppProviders>
        <SearchBar {...barProps({ toCode: 'MAD' })} />
      </AppProviders>,
    )
    rerender(
      <AppProviders>
        <SearchBar {...barProps({ toCode: 'MAD', from: buenosAires, to: barajas })} />
      </AppProviders>,
    )
    expect(screen.getByRole('combobox', { name: 'Origen' })).toHaveValue('Buenos Aires · BUE')
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('Madrid Barajas · MAD')
  })

  it('keeps the place picked by the user when the resolved places arrive', async () => {
    const onSubmit = vi.fn()
    const { rerender } = render(
      <AppProviders>
        <SearchBar {...barProps({ toCode: 'LIS', onSubmit })} />
      </AppProviders>,
    )
    await userEvent.clear(screen.getByRole('combobox', { name: 'Destino' }))
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'mad')
    await userEvent.click(await screen.findByRole('option', { name: 'Madrid · MAD' }))
    rerender(
      <AppProviders>
        <SearchBar {...barProps({ toCode: 'LIS', from: buenosAires, onSubmit })} />
      </AppProviders>,
    )
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('Madrid · MAD')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(onSubmit).toHaveBeenCalledWith({ from: 'BUE', to: 'MAD', month: '2026-11' })
  })
})
