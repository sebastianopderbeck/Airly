import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Combobox from './Combobox'

interface City {
  code: string
  name: string
}

const madrid: City = { code: 'MAD', name: 'Madrid' }
const malaga: City = { code: 'AGP', name: 'Málaga' }
const cities = [madrid, malaga]

interface HarnessProps {
  onSelect: (city: City) => void
  isLoading?: boolean
}

const Harness = ({ onSelect, isLoading = false }: HarnessProps): React.JSX.Element => {
  const [inputValue, setInputValue] = useState('')
  return (
    <Combobox<City>
      label="Destino"
      items={cities}
      getKey={(city) => city.code}
      getLabel={(city) => city.name}
      inputValue={inputValue}
      onInputChange={setInputValue}
      onSelect={onSelect}
      isLoading={isLoading}
    />
  )
}

describe('Combobox', () => {
  it('selects the second item with ArrowDown twice and Enter', async () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    await userEvent.type(screen.getByRole('combobox', { name: 'Destino' }), 'M')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenCalledWith(malaga)
  })

  it('exposes the active option through aria-activedescendant', async () => {
    render(<Harness onSelect={() => undefined} />)
    const input = screen.getByRole('combobox', { name: 'Destino' })
    await userEvent.type(input, 'M')
    await userEvent.keyboard('{ArrowDown}')
    const active = screen.getByRole('option', { name: 'Madrid' })
    expect(input).toHaveAttribute('aria-activedescendant', active.id)
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(input).toHaveAttribute('aria-controls', screen.getByRole('listbox').id)
  })

  it('closes the listbox with Escape', async () => {
    render(<Harness onSelect={() => undefined} />)
    const input = screen.getByRole('combobox', { name: 'Destino' })
    await userEvent.type(input, 'M')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-expanded', 'false')
  })

  it('selects an option by click', async () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    await userEvent.type(screen.getByRole('combobox'), 'M')
    await userEvent.click(screen.getByRole('option', { name: 'Madrid' }))
    expect(onSelect).toHaveBeenCalledWith(madrid)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('wraps ArrowUp to the last item', async () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    await userEvent.type(screen.getByRole('combobox'), 'M')
    await userEvent.keyboard('{ArrowUp}{Enter}')
    expect(onSelect).toHaveBeenCalledWith(malaga)
  })

  it('shows a busy status while loading', async () => {
    render(<Harness onSelect={() => undefined} isLoading />)
    await userEvent.type(screen.getByRole('combobox'), 'M')
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})

describe('Combobox with changing items', () => {
  it('never points aria-activedescendant to a missing option when items shrink', async () => {
    const onSelect = vi.fn()
    const renderWith = (items: City[]) => (
      <Combobox<City>
        label="Destino"
        items={items}
        getKey={(city) => city.code}
        getLabel={(city) => city.name}
        inputValue="M"
        onInputChange={() => undefined}
        onSelect={onSelect}
      />
    )
    const { rerender } = render(renderWith([madrid, malaga, { code: 'MIA', name: 'Miami' }]))
    const input = screen.getByRole('combobox', { name: 'Destino' })
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(input).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Málaga' }).id)
    rerender(renderWith([madrid]))
    expect(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{Enter}')
    expect(onSelect).not.toHaveBeenCalled()
  })
})
