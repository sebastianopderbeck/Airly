import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MonthNavigator from './MonthNavigator'

const TODAY = new Date(2026, 10, 26)

const renderNavigator = (month: string) => {
  const onChange = vi.fn()
  render(<MonthNavigator month={month} today={TODAY} onChange={onChange} />)
  return onChange
}

describe('MonthNavigator', () => {
  it('shows the month name', () => {
    renderNavigator('2027-03')
    expect(screen.getByRole('heading', { name: 'Marzo 2027' })).toBeInTheDocument()
  })

  it('moves to the next month going forward', async () => {
    const onChange = renderNavigator('2027-03')
    await userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(onChange).toHaveBeenCalledWith('2027-04', 1)
  })

  it('moves to the previous month going back', async () => {
    const onChange = renderNavigator('2027-03')
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(onChange).toHaveBeenCalledWith('2027-02', -1)
  })

  it('disables going back from the current month', () => {
    renderNavigator('2026-11')
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeEnabled()
  })

  it('disables going forward from the last allowed month', () => {
    renderNavigator('2027-10')
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeEnabled()
  })
})
