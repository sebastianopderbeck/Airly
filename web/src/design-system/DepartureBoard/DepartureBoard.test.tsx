import { act, render, screen } from '@testing-library/react'
import DepartureBoard from './DepartureBoard'

const motionPreference = vi.hoisted(() => ({ reduced: false }))

vi.mock('motion/react', () => ({
  useReducedMotion: (): boolean => motionPreference.reduced,
}))

const SETTLE_MS = 2000

const flapTexts = (): string =>
  Array.from(document.querySelectorAll('[aria-hidden="true"] > span'))
    .map((flap) => flap.textContent ?? '')
    .join('')

describe('DepartureBoard', () => {
  beforeEach(() => {
    motionPreference.reduced = false
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('announces the default label as status', () => {
    render(<DepartureBoard from="BUE" to="MAD" />)
    expect(screen.getByRole('status')).toHaveTextContent('Buscando en todos los proveedores…')
  })

  it('accepts a custom label', () => {
    render(<DepartureBoard from="BUE" to="MAD" label="Cargando" />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
  })

  it('hides the flaps from assistive technology', () => {
    render(<DepartureBoard from="BUE" to="MAD" />)
    expect(screen.getByRole('status').querySelector('[aria-hidden="true"]')).not.toBeNull()
  })

  it('spins random letters and settles on the codes', () => {
    render(<DepartureBoard from="BUE" to="MAD" />)
    act(() => {
      vi.advanceTimersByTime(100)
    })
    act(() => {
      vi.advanceTimersByTime(SETTLE_MS)
    })
    expect(flapTexts()).toBe('BUEMAD')
  })

  it('renders one flap per character', () => {
    render(<DepartureBoard from="MADR" to="NYC" />)
    expect(flapTexts()).toBe('MADRNYC')
  })

  it('shows the codes straight away with reduced motion and never schedules timers', () => {
    motionPreference.reduced = true
    render(<DepartureBoard from="BUE" to="MAD" />)
    expect(flapTexts()).toBe('BUEMAD')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('clears every timer on unmount', () => {
    const { unmount } = render(<DepartureBoard from="BUE" to="MAD" />)
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('restarts on a new target without leaking timers', () => {
    const { rerender, unmount } = render(<DepartureBoard from="BUE" to="MAD" />)
    rerender(<DepartureBoard from="MAD" to="NYC" />)
    act(() => {
      vi.advanceTimersByTime(SETTLE_MS)
    })
    expect(flapTexts()).toBe('MADNYC')
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
