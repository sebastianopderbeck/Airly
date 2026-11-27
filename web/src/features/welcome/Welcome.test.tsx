import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Welcome from './Welcome'

describe('Welcome', () => {
  beforeEach(() => {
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

  it('shows the title, the text, the chips and the three steps', () => {
    render(<Welcome origin="BUE" onPick={vi.fn()} />)
    expect(screen.getByRole('heading', { name: '¿A dónde querés volar?' })).toBeInTheDocument()
    expect(
      screen.getByText('Elegí un destino y te mostramos el día más barato de todo el mes.'),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(8)
    expect(screen.getByRole('button', { name: 'Madrid MAD' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Río de Janeiro RIO' })).toBeInTheDocument()
    const steps = screen.getByRole('list', { name: 'Pasos' })
    expect(within(steps).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '1Destino',
      '2Mirá el mes',
      '3Elegí el día',
    ])
  })

  it('omits the origin from the chips', () => {
    render(<Welcome origin="MAD" onPick={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Madrid MAD' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(7)
  })

  it('picks the destination on click', async () => {
    const onPick = vi.fn()
    render(<Welcome origin="BUE" onPick={onPick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Madrid MAD' }))
    expect(onPick).toHaveBeenCalledWith('MAD')
  })

  it('hides the animation from assistive tech', () => {
    const { container } = render(<Welcome origin="BUE" onPick={vi.fn()} />)
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
    expect(screen.queryByText('Madrid', { selector: '[aria-hidden="true"] *' })).toBeInTheDocument()
  })

  it('cycles the destination shown in the animation', () => {
    vi.useFakeTimers()
    const { container } = render(<Welcome origin="BUE" onPick={vi.fn()} />)
    const animationText = (): string => container.querySelector('[aria-hidden="true"]')?.textContent ?? ''
    expect(animationText()).toContain('Madrid')
    act(() => vi.advanceTimersByTime(4000))
    expect(animationText()).toContain('Miami')
  })
})
