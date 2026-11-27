import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Place } from '../../api/types'
import AppProviders from '../../app/providers'
import type { CommittedSearch, SearchRequest } from '../../domain/searchDraft'
import SearchBar from './SearchBar'
import useSearchDraft from './useSearchDraft'

const TODAY = new Date(2026, 10, 26)

const madrid: Place = { type: 'city', code: 'MAD', name: 'Madrid', airports: ['MAD'], country: 'ES' }
const buenosAires: Place = { type: 'city', code: 'BUE', name: 'Buenos Aires', airports: ['EZE', 'AEP'], country: 'AR' }
const barajas: Place = { type: 'airport', code: 'MAD', name: 'Madrid Barajas', airports: ['MAD'], country: 'ES' }

interface HarnessProps {
  committed: CommittedSearch
  onSubmit: (request: SearchRequest) => void
}

const Harness = ({ committed, onSubmit }: HarnessProps): React.JSX.Element => {
  const { draft, changeDraft } = useSearchDraft(committed)
  return <SearchBar draft={draft} today={TODAY} isSearching={false} onDraftChange={changeDraft} onSubmit={onSubmit} />
}

const committedSearch = (overrides: Partial<CommittedSearch> = {}): CommittedSearch => ({
  from: 'BUE',
  to: null,
  month: '2026-11',
  fromPlace: null,
  toPlace: null,
  ...overrides,
})

const harness = (committed: CommittedSearch, onSubmit: (request: SearchRequest) => void): React.JSX.Element => (
  <AppProviders>
    <Harness committed={committed} onSubmit={onSubmit} />
  </AppProviders>
)

const renderBar = (overrides: Partial<CommittedSearch> = {}) => {
  const onSubmit = vi.fn()
  const view = render(harness(committedSearch(overrides), onSubmit))
  const rerenderBar = (next: Partial<CommittedSearch>): void =>
    view.rerender(harness(committedSearch({ ...overrides, ...next }), onSubmit))
  return { onSubmit, rerenderBar }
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
    const { onSubmit } = renderBar()
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'mad')
    await userEvent.click(await screen.findByRole('option', { name: 'Madrid · MAD' }))
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(onSubmit).toHaveBeenCalledWith({ from: 'BUE', to: 'MAD', month: '2026-11' })
  })

  it('does not submit before Buscar is clicked', async () => {
    const { onSubmit } = renderBar()
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'mad')
    await userEvent.click(await screen.findByRole('option', { name: 'Madrid · MAD' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('disables Buscar when there is no destination', () => {
    renderBar()
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled()
  })

  it('disables Buscar when the destination equals the origin', () => {
    renderBar({ to: 'BUE' })
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled()
  })

  it('disables Buscar while searching', () => {
    render(
      <AppProviders>
        <SearchBar
          draft={{ origin: { place: null, code: 'BUE' }, destination: { place: null, code: 'MAD' }, month: '2026-11' }}
          today={TODAY}
          isSearching
          onDraftChange={vi.fn()}
          onSubmit={vi.fn()}
        />
      </AppProviders>,
    )
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled()
  })

  it('lists the allowed months and submits the chosen one', async () => {
    const { onSubmit } = renderBar({ to: 'MAD' })
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), 'Diciembre 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(onSubmit).toHaveBeenCalledWith({ from: 'BUE', to: 'MAD', month: '2026-12' })
  })

  it('shows the code as fallback when there is no place object', () => {
    renderBar({ to: 'MAD' })
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('MAD')
  })

  it('shows the places once they are resolved', () => {
    const { rerenderBar } = renderBar({ to: 'MAD' })
    rerenderBar({ fromPlace: buenosAires, toPlace: barajas })
    expect(screen.getByRole('combobox', { name: 'Origen' })).toHaveValue('Buenos Aires · BUE')
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('Madrid Barajas · MAD')
  })

  it('keeps the place picked by the user when the resolved places arrive', async () => {
    const { onSubmit, rerenderBar } = renderBar({ to: 'LIS' })
    await userEvent.clear(screen.getByRole('combobox', { name: 'Destino' }))
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'mad')
    await userEvent.click(await screen.findByRole('option', { name: 'Madrid · MAD' }))
    rerenderBar({ fromPlace: buenosAires })
    expect(screen.getByRole('combobox', { name: 'Destino' })).toHaveValue('Madrid · MAD')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(onSubmit).toHaveBeenCalledWith({ from: 'BUE', to: 'MAD', month: '2026-11' })
  })

  it('drops the unsubmitted picks when another search is committed', async () => {
    const { rerenderBar } = renderBar({ to: 'MAD' })
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Mes' }), 'Diciembre 2026')
    rerenderBar({ to: 'LIS', month: '2027-01' })
    expect(screen.getByRole('combobox', { name: 'Mes' })).toHaveValue('2027-01')
    rerenderBar({ to: 'MAD', month: '2026-11' })
    expect(screen.getByRole('combobox', { name: 'Mes' })).toHaveValue('2026-11')
  })
})
