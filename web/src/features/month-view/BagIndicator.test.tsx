import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BagIndicatorView } from '../../domain/bagIndicator'
import BagIndicator from './BagIndicator'
import iconStyles from './BagIcon.module.css'

const iconClass = (name: string): string => iconStyles[name] ?? `missing-${name}`

const FEE: BagIndicatorView = {
  kind: 'fee',
  title: 'Incluye valija +US$ 70',
  detail: 'Tarifa publicada por la aerolínea · est.',
}
const GENERIC: BagIndicatorView = {
  kind: 'generic',
  title: 'Valija ~+US$ 60',
  detail: 'Estimado genérico para vuelos intercontinentales',
}
const INCLUDED: BagIndicatorView = {
  kind: 'included',
  title: 'Valija incluida',
  detail: 'Según la tarifa de la aerolínea · est.',
}
const NOT_INCLUDED: BagIndicatorView = {
  kind: 'notIncluded',
  title: 'Sin valija incluida',
  detail: 'Costo de la valija sin dato · est.',
}
const UNKNOWN: BagIndicatorView = {
  kind: 'unknown',
  title: 'Valija: sin dato',
  detail: 'No tenemos datos de esta aerolínea',
}

const iconOf = (bag: BagIndicatorView): SVGElement => {
  const { unmount } = render(<BagIndicator bag={bag} />)
  const icon = screen.getByRole('img').querySelector('svg')
  if (icon === null) throw new Error('bag indicator without svg')
  unmount()
  return icon
}

describe('BagIndicator', () => {
  it('names the icon with both tooltip lines', () => {
    render(<BagIndicator bag={FEE} />)
    expect(
      screen.getByRole('img', { name: 'Incluye valija +US$ 70. Tarifa publicada por la aerolínea · est.' }),
    ).toHaveAttribute('tabindex', '0')
  })

  it('does not repeat its name as a description', () => {
    render(<BagIndicator bag={FEE} />)
    expect(screen.getByRole('img')).not.toHaveAttribute('aria-describedby')
  })

  it('renders an 18 px icon without visible text', () => {
    render(<BagIndicator bag={FEE} />)
    const icon = screen.getByRole('img')
    expect(icon.querySelector('svg')).toHaveAttribute('width', '18')
    expect(icon).toHaveTextContent('')
  })

  it('shows the value in bold and its source below on focus', async () => {
    render(<BagIndicator bag={FEE} />)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    await userEvent.tab()
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip).toHaveTextContent('Incluye valija +US$ 70Tarifa publicada por la aerolínea · est.')
    expect(tooltip.querySelector('strong')).toHaveTextContent('Incluye valija +US$ 70')
    expect(screen.getByRole('img')).not.toHaveAttribute('aria-describedby')
  })

  it('colors the icon by case', () => {
    expect(iconOf(INCLUDED)).toHaveClass(iconClass('positive'))
    expect(iconOf(FEE)).toHaveClass(iconClass('warning'))
    expect(iconOf(GENERIC)).toHaveClass(iconClass('warning'))
    expect(iconOf(NOT_INCLUDED)).toHaveClass(iconClass('negative'))
    expect(iconOf(UNKNOWN)).toHaveClass(iconClass('neutral'))
  })

  it('dashes the outline of the generic estimate only', () => {
    expect(iconOf(GENERIC)).toHaveClass(iconClass('dashed'))
    expect(iconOf(FEE)).not.toHaveClass(iconClass('dashed'))
    expect(iconOf(INCLUDED)).not.toHaveClass(iconClass('dashed'))
  })
})
