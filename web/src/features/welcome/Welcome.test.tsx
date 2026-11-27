import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Welcome from './Welcome'
import styles from './Welcome.module.css'

const motionPreference = vi.hoisted(() => ({ reduced: false }))

vi.mock('motion/react', () => ({
  useReducedMotion: (): boolean => motionPreference.reduced,
}))

const heroOf = (container: HTMLElement): HTMLElement | null =>
  container.querySelector<HTMLElement>('[aria-hidden="true"]')

describe('Welcome', () => {
  beforeEach(() => {
    motionPreference.reduced = false
  })

  afterEach(() => {
    vi.useRealTimers()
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

  it('renders the chips as plain buttons, not toggles', () => {
    render(<Welcome origin="BUE" onPick={vi.fn()} />)
    screen.getAllByRole('button').forEach((chip) => expect(chip).not.toHaveAttribute('aria-pressed'))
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
    const animationText = (): string => heroOf(container)?.textContent ?? ''
    expect(animationText()).toContain('Madrid')
    act(() => vi.advanceTimersByTime(4000))
    expect(animationText()).toContain('Miami')
  })

  it('keeps the first destination lit and schedules no timers with reduced motion', () => {
    motionPreference.reduced = true
    vi.useFakeTimers()
    const { container } = render(<Welcome origin="BUE" onPick={vi.fn()} />)
    expect(vi.getTimerCount()).toBe(0)
    act(() => vi.advanceTimersByTime(12000))
    expect(heroOf(container)?.textContent).toContain('Madrid')
    expect(screen.getByRole('button', { name: 'Madrid MAD' })).toHaveClass(styles['lit'] ?? 'missing-lit')
    expect(screen.getByRole('button', { name: 'Miami MIA' })).not.toHaveClass(styles['lit'] ?? 'missing-lit')
  })

  it('hands the route and the cycle period to the animation styles', () => {
    const { container } = render(<Welcome origin="BUE" onPick={vi.fn()} />)
    const hero = heroOf(container)
    expect(hero?.style.getPropertyValue('--route-cycle')).toBe('4000ms')
    expect(hero?.style.getPropertyValue('--route-path')).toBe('path("M 40 80 C 110 0, 200 0, 270 62")')
    expect(hero?.querySelector('path')?.getAttribute('d')).toBe('M 40 80 C 110 0, 200 0, 270 62')
  })
})
