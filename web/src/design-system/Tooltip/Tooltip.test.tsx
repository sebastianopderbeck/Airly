import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Tooltip from './Tooltip'

const renderTooltip = () =>
  render(
    <>
      <Tooltip content="Valija incluida">
        <span tabIndex={0} role="img" aria-label="Valija">
          🧳
        </span>
      </Tooltip>
      <button type="button">Después</button>
    </>,
  )

const trigger = (): HTMLElement => screen.getByRole('img', { name: 'Valija' })

describe('Tooltip', () => {
  it('starts hidden', () => {
    renderTooltip()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(screen.getByRole('tooltip', { hidden: true })).not.toBeVisible()
  })

  it('describes the trigger with the tooltip', () => {
    renderTooltip()
    const tooltip = screen.getByRole('tooltip', { hidden: true })
    expect(trigger()).toHaveAttribute('aria-describedby', tooltip.id)
    expect(tooltip.id).not.toBe('')
  })

  it('leaves the trigger undescribed when its name already says the same', async () => {
    render(
      <Tooltip content="Valija incluida" describesTrigger={false}>
        <span tabIndex={0} role="img" aria-label="Valija incluida">
          🧳
        </span>
      </Tooltip>,
    )
    const icon = screen.getByRole('img', { name: 'Valija incluida' })
    expect(icon).not.toHaveAttribute('aria-describedby')
    await userEvent.tab()
    expect(screen.getByRole('tooltip')).toHaveTextContent('Valija incluida')
  })

  it('keeps a description the trigger already had', () => {
    render(
      <Tooltip content="Valija incluida">
        <button type="button" aria-describedby="propia">
          Valija
        </button>
      </Tooltip>,
    )
    const tooltip = screen.getByRole('tooltip', { hidden: true })
    expect(screen.getByRole('button', { name: 'Valija' })).toHaveAttribute('aria-describedby', `propia ${tooltip.id}`)
  })

  it('shows on hover and hides on leave', async () => {
    renderTooltip()
    await userEvent.hover(trigger())
    expect(screen.getByRole('tooltip')).toHaveTextContent('Valija incluida')
    await userEvent.unhover(trigger())
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('shows on focus and hides on blur', async () => {
    renderTooltip()
    await userEvent.tab()
    expect(trigger()).toHaveFocus()
    expect(screen.getByRole('tooltip')).toHaveTextContent('Valija incluida')
    await userEvent.tab()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('hides on Escape while focused', async () => {
    renderTooltip()
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(trigger()).toHaveFocus()
  })

  it('hides on Escape while hovered', async () => {
    renderTooltip()
    await userEvent.hover(trigger())
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('shows again after Escape on the next focus', async () => {
    renderTooltip()
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')
    act(() => trigger().blur())
    act(() => trigger().focus())
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
  })

  it('stays open while hovered after the trigger loses focus', async () => {
    renderTooltip()
    await userEvent.hover(trigger())
    act(() => trigger().focus())
    act(() => trigger().blur())
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
  })

  it('never opens when disabled', async () => {
    render(
      <Tooltip content="Valija incluida" disabled>
        <span tabIndex={0} role="img" aria-label="Valija">
          🧳
        </span>
      </Tooltip>,
    )
    await userEvent.tab()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
