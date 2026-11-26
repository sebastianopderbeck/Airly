import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ToggleChip from './ToggleChip'

describe('ToggleChip', () => {
  it('reflects aria-checked for a switch', () => {
    const { rerender } = render(
      <ToggleChip role="switch" checked={false} onClick={() => undefined}>
        Directo
      </ToggleChip>,
    )
    expect(screen.getByRole('switch', { name: 'Directo' })).toHaveAttribute('aria-checked', 'false')
    rerender(
      <ToggleChip role="switch" checked onClick={() => undefined}>
        Directo
      </ToggleChip>,
    )
    expect(screen.getByRole('switch', { name: 'Directo' })).toHaveAttribute('aria-checked', 'true')
  })

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn()
    render(
      <ToggleChip role="switch" checked={false} onClick={onClick}>
        Directo
      </ToggleChip>,
    )
    await userEvent.click(screen.getByRole('switch'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('supports the radio role', () => {
    render(
      <ToggleChip role="radio" checked onClick={() => undefined}>
        Hasta 1 escala
      </ToggleChip>,
    )
    expect(screen.getByRole('radio', { name: 'Hasta 1 escala' })).toHaveAttribute('aria-checked', 'true')
  })
})
