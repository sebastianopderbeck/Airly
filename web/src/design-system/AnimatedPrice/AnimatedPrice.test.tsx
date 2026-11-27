import { act, render, screen } from '@testing-library/react'
import AnimatedPrice from './AnimatedPrice'

const motion = vi.hoisted(() => ({
  animate: vi.fn(),
  stop: vi.fn(),
  reducedMotion: false,
}))

vi.mock('motion/react', () => ({
  animate: motion.animate,
  useReducedMotion: () => motion.reducedMotion,
}))

interface AnimateOptions {
  duration: number
  ease: number[]
  onUpdate: (current: number) => void
}

const format = (n: number): string => `US$ ${n}`

const lastOptions = (): AnimateOptions => motion.animate.mock.lastCall?.[2] as AnimateOptions

describe('AnimatedPrice', () => {
  beforeEach(() => {
    motion.animate.mockReset()
    motion.stop.mockReset()
    motion.animate.mockReturnValue({ stop: motion.stop })
    motion.reducedMotion = false
  })

  it('starts the first render from value times fromRatio and counts to value', () => {
    render(<AnimatedPrice value={520} format={format} fromRatio={0.6} />)
    expect(screen.getByText('US$ 312')).toBeInTheDocument()
    expect(motion.animate).toHaveBeenCalledTimes(1)
    expect(motion.animate.mock.lastCall?.[0]).toBe(312)
    expect(motion.animate.mock.lastCall?.[1]).toBe(520)
    expect(lastOptions().duration).toBe(0.55)
    expect(lastOptions().ease).toEqual([0.2, 0.8, 0.2, 1])
  })

  it('renders the progress reported by the animation', () => {
    render(<AnimatedPrice value={520} format={format} fromRatio={0.6} />)
    act(() => lastOptions().onUpdate(450))
    expect(screen.getByText('US$ 450')).toBeInTheDocument()
  })

  it('starts a change from the currently displayed value and stops the previous animation', () => {
    const { rerender } = render(<AnimatedPrice value={520} format={format} />)
    act(() => lastOptions().onUpdate(400))
    rerender(<AnimatedPrice value={430} format={format} />)
    expect(motion.stop).toHaveBeenCalledTimes(1)
    expect(motion.animate.mock.lastCall?.[0]).toBe(400)
    expect(motion.animate.mock.lastCall?.[1]).toBe(430)
  })

  it('stops the animation on unmount', () => {
    const { unmount } = render(<AnimatedPrice value={520} format={format} fromRatio={0.6} />)
    unmount()
    expect(motion.stop).toHaveBeenCalledTimes(1)
  })

  it('shows a dash for null without animating', () => {
    render(<AnimatedPrice value={null} format={format} />)
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(motion.animate).not.toHaveBeenCalled()
  })

  it('goes from dash to a number counting from value times fromRatio', () => {
    const { rerender } = render(<AnimatedPrice value={520} format={format} />)
    rerender(<AnimatedPrice value={null} format={format} fromRatio={0.5} />)
    expect(screen.getByText('—')).toBeInTheDocument()
    rerender(<AnimatedPrice value={300} format={format} fromRatio={0.5} />)
    expect(screen.getByText('US$ 150')).toBeInTheDocument()
    expect(motion.animate.mock.lastCall?.[0]).toBe(150)
    expect(motion.animate.mock.lastCall?.[1]).toBe(300)
  })

  it('sets the value directly with reduced motion', () => {
    motion.reducedMotion = true
    const { rerender } = render(<AnimatedPrice value={520} format={format} fromRatio={0.6} />)
    expect(screen.getByText('US$ 520')).toBeInTheDocument()
    rerender(<AnimatedPrice value={430} format={format} fromRatio={0.6} />)
    expect(screen.getByText('US$ 430')).toBeInTheDocument()
    expect(motion.animate).not.toHaveBeenCalled()
  })
})
