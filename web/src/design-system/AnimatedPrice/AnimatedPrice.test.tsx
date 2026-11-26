import { render, screen } from '@testing-library/react'
import AnimatedPrice from './AnimatedPrice'

describe('AnimatedPrice', () => {
  it('shows the formatted final value', async () => {
    render(<AnimatedPrice value={520} format={(n) => `US$ ${n}`} fromRatio={0.6} />)
    expect(await screen.findByText('US$ 520')).toBeInTheDocument()
  })

  it('shows a dash for null', () => {
    render(<AnimatedPrice value={null} format={(n) => `US$ ${n}`} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('shows the new value after it changes', async () => {
    const format = (n: number): string => `US$ ${n}`
    const { rerender } = render(<AnimatedPrice value={520} format={format} />)
    rerender(<AnimatedPrice value={430} format={format} />)
    expect(await screen.findByText('US$ 430')).toBeInTheDocument()
  })

  it('unmounts without errors', () => {
    const { unmount } = render(<AnimatedPrice value={520} format={(n) => `${n}`} fromRatio={0.6} />)
    expect(() => unmount()).not.toThrow()
  })
})
