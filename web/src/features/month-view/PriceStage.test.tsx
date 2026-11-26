import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DayResult } from '../../api/types'
import { DEFAULT_FILTERS } from '../../domain/flightFilters'
import { formatDayTitle } from '../../domain/flightText'
import { cheapestDay, summarizeMonth } from '../../domain/monthPrices'
import { levelThresholds } from '../../domain/priceLevel'
import { makeDay, makeFlight } from '../../test/fixtures'
import PriceStage from './PriceStage'
import type { PriceStageProps } from './PriceStage'

const MONTH = '2027-03'
const DAYS_IN_MARCH = 31
const LAST_PAST_DAY = 3
const CHEAPEST_DAY = 6
const ERROR_DAY = 8
const EMPTY_DAY = 10

const dateOf = (day: number): string => `${MONTH}-${String(day).padStart(2, '0')}`

const dayResult = (day: number): DayResult => {
  const date = dateOf(day)
  if (day <= LAST_PAST_DAY) return makeDay({ date, status: 'past', fetchedAt: null, flights: [] })
  if (day === ERROR_DAY) return makeDay({ date, status: 'error', flights: [] })
  if (day === EMPTY_DAY) return makeDay({ date, status: 'empty', flights: [] })
  const price = day === CHEAPEST_DAY ? 520 : 600 + day * 5
  return makeDay({ date, flights: [makeFlight({ id: `LA-${date}`, price })] })
}

const summaries = summarizeMonth(
  Array.from({ length: DAYS_IN_MARCH }, (_, offset) => dayResult(offset + 1)),
  DEFAULT_FILTERS,
  (flight) => flight.price,
)
const prices = summaries.flatMap((summary) => (summary.minPrice === null ? [] : [summary.minPrice]))

const baseProps: PriceStageProps = {
  month: MONTH,
  summaries,
  thresholds: levelThresholds(prices),
  range: { min: Math.min(...prices), max: Math.max(...prices) },
  cheapestDate: cheapestDay(summaries)?.date ?? null,
  selectedDate: dateOf(CHEAPEST_DAY),
  view: 'calendar',
  currency: 'USD',
  isLoading: false,
  direction: 1,
  dataVersion: 1,
  onSelect: () => undefined,
}

const renderStage = (overrides: Partial<PriceStageProps> = {}) => {
  const onSelect = vi.fn()
  const props: PriceStageProps = { ...baseProps, onSelect, ...overrides }
  const view = render(<PriceStage {...props} />)
  const rerenderStage = (next: Partial<PriceStageProps>): void =>
    view.rerender(<PriceStage {...props} {...next} />)
  return { onSelect, rerenderStage }
}

const monthGroup = (): HTMLElement => screen.getByRole('group', { name: 'Precios de Marzo 2027' })

const dayButtons = (): HTMLElement[] => within(monthGroup()).getAllByRole('button')

const dayButton = (day: number): HTMLElement =>
  screen.getByRole('button', { name: (name) => name.startsWith(`${formatDayTitle(dateOf(day))},`) })

const ariaLabels = (buttons: HTMLElement[]): Array<string | null> =>
  buttons.map((button) => button.getAttribute('aria-label'))

describe('PriceStage', () => {
  it('renders one button per day of March 2027 inside the month group', () => {
    renderStage()
    expect(dayButtons()).toHaveLength(DAYS_IN_MARCH)
  })

  it('labels the cheapest day with its price and the cheapest mark', () => {
    renderStage()
    expect(screen.getByRole('button', { name: 'Sábado 6 de marzo, US$ 520, el más barato' })).toBeInTheDocument()
  })

  it('labels a regular priced day with its price', () => {
    renderStage()
    expect(screen.getByRole('button', { name: 'Domingo 7 de marzo, US$ 635' })).toBeInTheDocument()
  })

  it('disables past days', () => {
    renderStage()
    expect(screen.getByRole('button', { name: 'Lunes 1 de marzo, día pasado' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Miércoles 3 de marzo, día pasado' })).toBeDisabled()
    expect(dayButton(4)).toBeEnabled()
  })

  it('shows a failed day as not consulted with an alert mark', () => {
    renderStage()
    const failed = screen.getByRole('button', { name: 'Lunes 8 de marzo, no se pudo consultar' })
    expect(failed).toBeEnabled()
    expect(within(failed).getByText('!')).toBeInTheDocument()
  })

  it('labels a day without matching flights', () => {
    renderStage()
    expect(screen.getByRole('button', { name: 'Miércoles 10 de marzo, sin vuelos con estos filtros' })).toBeEnabled()
  })

  it('selects a day on click', async () => {
    const { onSelect } = renderStage()
    await userEvent.click(dayButton(12))
    expect(onSelect).toHaveBeenCalledWith('2027-03-12')
  })

  it('marks only the selected day as pressed', () => {
    renderStage()
    expect(dayButton(CHEAPEST_DAY)).toHaveAttribute('aria-pressed', 'true')
    expect(dayButton(7)).toHaveAttribute('aria-pressed', 'false')
  })

  describe('keyboard', () => {
    it('keeps a single tab stop on the selected day', async () => {
      renderStage()
      const tabStops = dayButtons().filter((button) => button.tabIndex === 0)
      expect(tabStops).toEqual([dayButton(CHEAPEST_DAY)])
      await userEvent.tab()
      expect(dayButton(CHEAPEST_DAY)).toHaveFocus()
    })

    it('puts the tab stop on the first non-past day when nothing is selected', () => {
      renderStage({ selectedDate: null })
      expect(dayButtons().filter((button) => button.tabIndex === 0)).toEqual([dayButton(4)])
    })

    it('moves focus and selection to the next day with ArrowRight', async () => {
      const { onSelect } = renderStage()
      await userEvent.tab()
      await userEvent.keyboard('{ArrowRight}')
      expect(onSelect).toHaveBeenCalledWith('2027-03-07')
      expect(dayButton(7)).toHaveFocus()
    })

    it('moves one week down with ArrowDown', async () => {
      const { onSelect } = renderStage()
      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')
      expect(onSelect).toHaveBeenCalledWith('2027-03-13')
      expect(dayButton(13)).toHaveFocus()
    })

    it('moves one week up with ArrowUp', async () => {
      const { onSelect } = renderStage({ selectedDate: dateOf(20) })
      await userEvent.tab()
      await userEvent.keyboard('{ArrowUp}')
      expect(onSelect).toHaveBeenCalledWith('2027-03-13')
    })

    it('goes to the first non-past day with Home and to the last day with End', async () => {
      const { onSelect } = renderStage()
      await userEvent.tab()
      await userEvent.keyboard('{Home}')
      expect(onSelect).toHaveBeenLastCalledWith('2027-03-04')
      expect(dayButton(4)).toHaveFocus()
      await userEvent.keyboard('{End}')
      expect(onSelect).toHaveBeenLastCalledWith('2027-03-31')
      expect(dayButton(31)).toHaveFocus()
    })

    it('never lands on past days with the arrows', async () => {
      const { onSelect } = renderStage({ selectedDate: dateOf(4) })
      await userEvent.tab()
      await userEvent.keyboard('{ArrowLeft}')
      expect(onSelect).not.toHaveBeenCalled()
      expect(dayButton(4)).toHaveFocus()
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
      expect(onSelect).toHaveBeenLastCalledWith('2027-03-09')
      await userEvent.keyboard('{ArrowUp}')
      expect(onSelect).toHaveBeenCalledTimes(5)
      expect(dayButton(9)).toHaveFocus()
    })

    it('moves day by day with the vertical arrows in the chart', async () => {
      const { onSelect } = renderStage({ view: 'chart' })
      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')
      expect(onSelect).toHaveBeenLastCalledWith('2027-03-07')
      await userEvent.keyboard('{ArrowUp}')
      expect(onSelect).toHaveBeenLastCalledWith('2027-03-06')
    })
  })

  describe('chart view', () => {
    it('keeps the same 31 buttons with the same labels', () => {
      const { rerenderStage } = renderStage()
      const calendarButtons = dayButtons()
      rerenderStage({ view: 'chart' })
      const chartButtons = dayButtons()
      expect(chartButtons).toHaveLength(DAYS_IN_MARCH)
      expect(chartButtons.every((button, index) => button === calendarButtons[index])).toBe(true)
      expect(ariaLabels(chartButtons)).toEqual(ariaLabels(calendarButtons))
    })

    it('keeps focus on the same day when the view changes', async () => {
      const { rerenderStage } = renderStage()
      await userEvent.tab()
      rerenderStage({ view: 'chart' })
      expect(dayButton(CHEAPEST_DAY)).toHaveFocus()
    })
  })

  describe('data updates', () => {
    it('keeps the same day buttons when new data arrives', async () => {
      const { rerenderStage } = renderStage()
      await userEvent.tab()
      const before = dayButtons()
      rerenderStage({ dataVersion: 2 })
      expect(dayButtons().every((button, index) => button === before[index])).toBe(true)
      expect(dayButton(CHEAPEST_DAY)).toHaveFocus()
    })

    it('counts prices up from 60% again when a new data version arrives', async () => {
      const { rerenderStage } = renderStage()
      expect(within(dayButton(CHEAPEST_DAY)).getByText('US$ 312')).toBeInTheDocument()
      expect(await within(dayButton(CHEAPEST_DAY)).findByText('US$ 520')).toBeInTheDocument()
      rerenderStage({ view: 'chart' })
      expect(within(dayButton(CHEAPEST_DAY)).getByText('US$ 520')).toBeInTheDocument()
      rerenderStage({ dataVersion: 2 })
      expect(within(dayButton(CHEAPEST_DAY)).getByText('US$ 312')).toBeInTheDocument()
    })

    it('shows a price revealed by a filter change without counting from 60%', () => {
      const { rerenderStage } = renderStage()
      const revealed = summaries.map((summary) =>
        summary.date === dateOf(EMPTY_DAY) ? { ...summary, state: 'ok' as const, minPrice: 700 } : summary,
      )
      rerenderStage({ summaries: revealed })
      expect(within(dayButton(EMPTY_DAY)).getByText('US$ 700')).toBeInTheDocument()
    })

    it('slides to the new month and removes the previous one', async () => {
      const { rerenderStage } = renderStage()
      rerenderStage({ month: '2027-04', summaries: [], cheapestDate: null, selectedDate: null, isLoading: true })
      const april = screen.getByRole('group', { name: 'Precios de Abril 2027' })
      expect(within(april).getAllByRole('button')).toHaveLength(30)
      await waitFor(() => {
        expect(screen.queryByRole('group', { name: 'Precios de Marzo 2027' })).not.toBeInTheDocument()
      })
    })
  })

  describe('loading', () => {
    it('shows the plane loader status', () => {
      renderStage({ isLoading: true })
      expect(screen.getByRole('status')).toHaveTextContent('Buscando en todos los proveedores…')
    })

    it('keeps one disabled cell per day while loading', () => {
      renderStage({ isLoading: true })
      const buttons = dayButtons()
      expect(buttons).toHaveLength(DAYS_IN_MARCH)
      expect(buttons.every((button) => button.hasAttribute('disabled'))).toBe(true)
      expect(monthGroup()).toHaveAttribute('aria-busy', 'true')
    })

    it('does not show the loader once the prices are ready', () => {
      renderStage()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })
  })
})
