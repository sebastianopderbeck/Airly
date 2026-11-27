import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ThemeToggle from './ThemeToggle'

describe('ThemeToggle', () => {
  it('offers dark mode when the theme is light', () => {
    render(<ThemeToggle theme="light" onToggle={() => undefined} />)
    expect(screen.getByRole('button', { name: 'Cambiar a modo oscuro' })).toHaveTextContent('☾')
  })

  it('offers light mode when the theme is dark', () => {
    render(<ThemeToggle theme="dark" onToggle={() => undefined} />)
    expect(screen.getByRole('button', { name: 'Cambiar a modo claro' })).toHaveTextContent('☀')
  })

  it('reports the numeric center of the button on click', async () => {
    const onToggle = vi.fn()
    render(<ThemeToggle theme="light" onToggle={onToggle} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onToggle).toHaveBeenCalledTimes(1)
    const [origin] = onToggle.mock.calls[0] as [{ x: number; y: number }]
    expect(typeof origin.x).toBe('number')
    expect(typeof origin.y).toBe('number')
  })
})
