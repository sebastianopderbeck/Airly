import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SegmentedControl from './SegmentedControl'

type View = 'calendar' | 'chart'

const options = [
  { value: 'calendar', label: 'Calendario' },
  { value: 'chart', label: 'Gráfico' },
] as const

describe('SegmentedControl', () => {
  it('marks the active option as checked', () => {
    render(<SegmentedControl<View> options={options} value="calendar" onChange={() => undefined} ariaLabel="Vista" />)
    expect(screen.getByRole('radiogroup', { name: 'Vista' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Calendario' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Gráfico' })).toHaveAttribute('aria-checked', 'false')
  })

  it('moves the selection with ArrowRight', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl<View> options={options} value="calendar" onChange={onChange} ariaLabel="Vista" />)
    screen.getByRole('radio', { name: 'Calendario' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalledWith('chart')
  })

  it('wraps around with ArrowLeft', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl<View> options={options} value="calendar" onChange={onChange} ariaLabel="Vista" />)
    screen.getByRole('radio', { name: 'Calendario' }).focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenCalledWith('chart')
  })

  it('does not select a disabled option by click', async () => {
    const onChange = vi.fn()
    const withDisabled = [
      { value: 'calendar', label: 'Calendario' },
      { value: 'chart', label: 'Gráfico', disabled: true, title: 'No disponible' },
    ] as const
    render(<SegmentedControl<View> options={withDisabled} value="calendar" onChange={onChange} ariaLabel="Vista" />)
    const disabled = screen.getByRole('radio', { name: 'Gráfico' })
    expect(disabled).toBeDisabled()
    expect(disabled).toHaveAttribute('title', 'No disponible')
    await userEvent.click(disabled)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('skips disabled options with the keyboard', async () => {
    const onChange = vi.fn()
    const three = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B', disabled: true },
      { value: 'c', label: 'C' },
    ] as const
    render(<SegmentedControl<'a' | 'b' | 'c'> options={three} value="a" onChange={onChange} ariaLabel="Letras" />)
    screen.getByRole('radio', { name: 'A' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalledWith('c')
  })

  it('uses roving tabindex', () => {
    render(<SegmentedControl<View> options={options} value="chart" onChange={() => undefined} ariaLabel="Vista" />)
    expect(screen.getByRole('radio', { name: 'Gráfico' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('radio', { name: 'Calendario' })).toHaveAttribute('tabindex', '-1')
  })
})
