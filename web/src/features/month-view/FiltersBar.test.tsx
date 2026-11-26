import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DEFAULT_FILTERS } from '../../domain/flightFilters'
import type { FlightFilters } from '../../domain/flightFilters'
import FiltersBar from './FiltersBar'

const renderBar = (filters: FlightFilters = DEFAULT_FILTERS) => {
  const onChange = vi.fn()
  render(<FiltersBar filters={filters} onChange={onChange} />)
  return onChange
}

describe('FiltersBar', () => {
  it('groups the stops options as radios with Hasta 1 escala checked by default', () => {
    renderBar()
    const group = screen.getByRole('radiogroup', { name: 'Escalas' })
    expect(within(group).getByRole('radio', { name: 'Directo' })).toHaveAttribute('aria-checked', 'false')
    expect(within(group).getByRole('radio', { name: 'Hasta 1 escala' })).toHaveAttribute('aria-checked', 'true')
  })

  it('switches to direct flights', async () => {
    const onChange = renderBar()
    await userEvent.click(screen.getByRole('radio', { name: 'Directo' }))
    expect(onChange).toHaveBeenCalledWith({ stops: 'direct', bagIncluded: false })
  })

  it('goes back to up to one stop keeping the bag filter', async () => {
    const onChange = renderBar({ stops: 'direct', bagIncluded: true })
    await userEvent.click(screen.getByRole('radio', { name: 'Hasta 1 escala' }))
    expect(onChange).toHaveBeenCalledWith({ stops: 'upToOne', bagIncluded: true })
  })

  it('turns the bag switch on', async () => {
    const onChange = renderBar()
    const bag = screen.getByRole('switch', { name: '🧳 Valija incluida (est.)' })
    expect(bag).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(bag)
    expect(onChange).toHaveBeenCalledWith({ stops: 'upToOne', bagIncluded: true })
  })

  it('turns the bag switch off keeping the stops filter', async () => {
    const onChange = renderBar({ stops: 'direct', bagIncluded: true })
    const bag = screen.getByRole('switch', { name: '🧳 Valija incluida (est.)' })
    expect(bag).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(bag)
    expect(onChange).toHaveBeenCalledWith({ stops: 'direct', bagIncluded: false })
  })
})
