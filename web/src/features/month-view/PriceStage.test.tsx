import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DayResult } from '../../api/types'
import { DEFAULT_FILTERS } from '../../domain/flightFilters'
import { formatDayTitle } from '../../domain/flightText'
import { cheapestDay, summarizeMonth } from '../../domain/monthPrices'
import { levelThresholds } from '../../domain/priceLevel'
import { makeDay, makeFlight } from '../../test/fixtures'
import dayStyles from './DayPrice.module.css'
import PriceStage from './PriceStage'
import type { PriceStageProps } from './PriceStage'
import stageStyles from './PriceStage.module.css'

const motionPreference = vi.hoisted(() => ({ reduced: false }))

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: (): boolean => motionPreference.reduced,
}))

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
  fairestDate: null,
  selectedDate: dateOf(CHEAPEST_DAY),
  view: 'calendar',
  currency: 'USD',
  routeCodes: { from: 'BUE', to: 'MAD' },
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

const daySlot = (day: number): HTMLElement => {
  const slot = dayButton(day).parentElement?.parentElement
  if (slot === null || slot === undefined) throw new Error(`No slot for day ${day}`)
  return slot
}

const ariaLabels = (buttons: HTMLElement[]): Array<string | null> =>
  buttons.map((button) => button.getAttribute('aria-label'))

const dayClass = (name: string): string => dayStyles[name] ?? `missing-${name}`

const stageClass = (name: string): string => stageStyles[name] ?? `missing-${name}`

const stagePart = (name: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`.${stageClass(name)}`)
  if (element === null) throw new Error(`No ${name} element`)
  return element
}

const enabledTabStops = (): HTMLElement[] =>
  screen.getAllByRole('button').filter((button) => button.tabIndex === 0 && !button.hasAttribute('disabled'))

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

  it('shows pesos in millions inside the cell and the full amount in its label', async () => {
    const pesosPerDollar = 2000
    const pesosSummaries = summarizeMonth(
      Array.from({ length: DAYS_IN_MARCH }, (_, offset) => dayResult(offset + 1)),
      DEFAULT_FILTERS,
      (flight) => flight.price * pesosPerDollar,
    )
    const pesos = pesosSummaries.flatMap((summary) => (summary.minPrice === null ? [] : [summary.minPrice]))
    renderStage({
      summaries: pesosSummaries,
      thresholds: levelThresholds(pesos),
      range: { min: Math.min(...pesos), max: Math.max(...pesos) },
      currency: 'ARS',
    })
    const cheapest = screen.getByRole('button', { name: 'Sábado 6 de marzo, $ 1.040.000, el más barato' })
    expect(await within(cheapest).findByText('$ 1,04 M')).toBeInTheDocument()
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

  describe('chart costs', () => {
    const chartText = (text: string): HTMLElement | null => screen.queryByText(text)

    it('shows the price axis with the minimum, middle and maximum of the month', () => {
      renderStage({ view: 'chart' })
      const plot = stagePart('plot')
      expect(plot).toHaveAttribute('aria-hidden', 'true')
      expect(plot).toHaveClass(stageClass('plot-visible'))
      const labels = [...plot.querySelectorAll(`.${stageClass('plot-label')}`)].map((label) => label.textContent)
      expect(labels).toEqual(['520', '638', '755'])
      expect(plot.querySelectorAll(`.${stageClass('guide')}`)).toHaveLength(3)
    })

    it('hides the price axis in the calendar', () => {
      renderStage()
      expect(stagePart('plot')).not.toHaveClass(stageClass('plot-visible'))
      expect(screen.queryByText(/^Mín /)).not.toBeInTheDocument()
      expect(chartText('★ US$ 520')).not.toBeInTheDocument()
    })

    it('draws a single guide when every price is equal', () => {
      renderStage({ view: 'chart', range: { min: 600, max: 600 } })
      expect(stagePart('plot').querySelectorAll(`.${stageClass('guide')}`)).toHaveLength(1)
    })

    it('flags the cheapest day with a star and the selected day with its price', () => {
      renderStage({ view: 'chart', selectedDate: dateOf(12) })
      expect(chartText('★ US$ 520')).toBeInTheDocument()
      expect(chartText('US$ 660')).toBeInTheDocument()
      const flags = [...document.querySelectorAll(`.${dayClass('flag')}`)]
      expect(flags).toHaveLength(2)
      flags.forEach((flag) => expect(flag).toHaveAttribute('aria-hidden', 'true'))
    })

    it('shows a single starred flag when the cheapest day is the selected one', () => {
      renderStage({ view: 'chart' })
      expect(document.querySelectorAll(`.${dayClass('flag')}`)).toHaveLength(1)
      expect(chartText('★ US$ 520')).toBeInTheDocument()
    })

    it('summarizes the month under the chart', () => {
      renderStage({ view: 'chart' })
      expect(screen.getByText('Mín US$ 520 · Promedio US$ 687 · Máx US$ 755')).toBeInTheDocument()
    })

    it('omits the summary when no day has a price', () => {
      renderStage({ view: 'chart', summaries: [], range: null, cheapestDate: null, selectedDate: null })
      expect(screen.queryByText(/^Mín /)).not.toBeInTheDocument()
    })

    it('shows the price and the day in a tooltip when a bar is focused', async () => {
      renderStage({ view: 'chart' })
      await userEvent.tab()
      expect(screen.getByRole('tooltip')).toHaveTextContent('US$ 520 · Sábado 6 de marzo')
      expect(dayButton(CHEAPEST_DAY)).not.toHaveAttribute('aria-describedby')
    })

    it('does not show a tooltip in the calendar', async () => {
      renderStage()
      await userEvent.tab()
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  describe('fairest day', () => {
    const FAIREST_DAY = 12
    const fairestLabel = /^Viernes 12 de marzo, US\$ 660, vuelo más justo del mes$/

    it('labels the fairest day and gives it the dashed outline', () => {
      renderStage({ fairestDate: dateOf(FAIREST_DAY) })
      const button = screen.getByRole('button', { name: fairestLabel })
      expect(button).toHaveClass(dayClass('fairest'))
      expect(dayButton(7)).not.toHaveClass(dayClass('fairest'))
    })

    it('puts the scale next to the day number in the calendar', () => {
      renderStage({ fairestDate: dateOf(FAIREST_DAY) })
      const mark = within(screen.getByRole('button', { name: fairestLabel })).getByText('⚖')
      expect(mark).toHaveAttribute('aria-hidden', 'true')
      expect(screen.getAllByText('⚖')).toHaveLength(1)
    })

    it('puts the scale above the bar in the chart', () => {
      renderStage({ view: 'chart', fairestDate: dateOf(FAIREST_DAY) })
      const mark = screen.getByText('⚖')
      expect(mark).toHaveAttribute('aria-hidden', 'true')
      expect(mark).toHaveClass(dayClass('fair-mark'))
      expect(daySlot(FAIREST_DAY)).toContainElement(mark)
      expect(screen.getAllByText('⚖')).toHaveLength(1)
    })

    it('explains the marks in a legend under the grid', () => {
      renderStage()
      expect(screen.getByText('★ día más barato · ⚖ día con el vuelo más justo')).toBeInTheDocument()
    })

    it('shows no scale in a month without prices', () => {
      renderStage({ summaries: [], range: null, cheapestDate: null, fairestDate: null, selectedDate: null })
      expect(screen.queryByText('⚖')).not.toBeInTheDocument()
      expect(document.querySelector(`.${dayClass('fairest')}`)).toBeNull()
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

    it('makes the exiting month inert while it slides out', async () => {
      const { onSelect, rerenderStage } = renderStage()
      rerenderStage({ month: '2027-04', summaries: [], cheapestDate: null, selectedDate: null })
      const exiting = within(monthGroup()).getAllByRole('button')
      expect(exiting.every((button) => button.hasAttribute('disabled'))).toBe(true)
      fireEvent.click(exiting[CHEAPEST_DAY - 1] ?? document.body)
      expect(onSelect).not.toHaveBeenCalled()
      const april = screen.getByRole('group', { name: 'Precios de Abril 2027' })
      expect(enabledTabStops()).toEqual([within(april).getAllByRole('button')[0]])
      await userEvent.tab()
      expect(screen.getByRole('button', { name: 'Jueves 1 de abril, sin vuelos con estos filtros' })).toHaveFocus()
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

  describe('styles', () => {
    it('colors each priced day by its price level', () => {
      renderStage()
      expect(dayButton(CHEAPEST_DAY)).toHaveClass(dayClass('low'))
      expect(dayButton(20)).toHaveClass(dayClass('mid'))
      expect(dayButton(31)).toHaveClass(dayClass('high'))
      for (const level of ['low', 'mid', 'high']) {
        expect(dayButton(ERROR_DAY)).not.toHaveClass(dayClass(level))
      }
    })

    it('marks empty, past, failed, cheapest and selected days', () => {
      renderStage()
      expect(dayButton(EMPTY_DAY)).toHaveClass(dayClass('none'))
      expect(screen.getByRole('button', { name: 'Lunes 1 de marzo, día pasado' })).toHaveClass(dayClass('past'))
      expect(dayButton(ERROR_DAY)).toHaveClass(dayClass('error'))
      expect(dayButton(CHEAPEST_DAY)).toHaveClass(dayClass('cheapest'), dayClass('selected'))
      for (const state of ['none', 'past', 'error', 'cheapest', 'selected']) {
        expect(dayButton(7)).not.toHaveClass(dayClass(state))
      }
    })

    it('places calendar days on the Monday-first grid', () => {
      renderStage()
      expect(daySlot(CHEAPEST_DAY)).toHaveStyle({ gridColumnStart: '6', gridRowStart: '1' })
      expect(daySlot(31)).toHaveStyle({ gridColumnStart: '3', gridRowStart: '5' })
      expect(daySlot(31).style.height).toBe('')
      expect(dayButton(31)).not.toHaveClass(dayClass('bar'))
    })

    it('turns each day into a bar sized by its price in the chart', () => {
      renderStage({ view: 'chart' })
      expect(daySlot(CHEAPEST_DAY).style.height).toBe('15%')
      expect(daySlot(31).style.height).toBe('100%')
      expect(daySlot(EMPTY_DAY).style.height).toBe('4%')
      expect(daySlot(31).style.gridColumnStart).toBe('')
      expect(dayButton(31)).toHaveClass(dayClass('bar'))
    })

    it('keeps each bar on the price level class of its calendar cell', () => {
      renderStage({ view: 'chart' })
      expect(dayButton(CHEAPEST_DAY)).toHaveClass(dayClass('bar'), dayClass('low'))
      expect(dayButton(20)).toHaveClass(dayClass('bar'), dayClass('mid'))
      expect(dayButton(31)).toHaveClass(dayClass('bar'), dayClass('high'))
    })

    it('shows the hidden day axis only in the chart', () => {
      const { rerenderStage } = renderStage()
      const axis = stagePart('axis')
      expect(axis).toHaveAttribute('aria-hidden', 'true')
      expect([...axis.children].map((tick) => tick.textContent)).toEqual(['1', '6', '11', '16', '21', '26', '31'])
      expect(axis).not.toHaveClass(stageClass('axis-visible'))
      rerenderStage({ view: 'chart' })
      expect(stagePart('axis')).toHaveClass(stageClass('axis-visible'))
    })

    it('fades the weekday header out in the chart', () => {
      const { rerenderStage } = renderStage()
      const weekdays = stagePart('weekdays')
      expect(weekdays).toHaveAttribute('aria-hidden', 'true')
      expect(weekdays).toHaveTextContent('LMMJVSD')
      expect(weekdays).not.toHaveClass(stageClass('faded'))
      rerenderStage({ view: 'chart' })
      expect(weekdays).toHaveClass(stageClass('faded'))
    })
  })

  describe('loading', () => {
    afterEach(() => {
      motionPreference.reduced = false
    })

    it('shows the departure board status with the route codes', () => {
      motionPreference.reduced = true
      renderStage({ isLoading: true, routeCodes: { from: 'MAD', to: 'NYC' } })
      expect(screen.getByRole('status')).toHaveTextContent('MADNYCBuscando en todos los proveedores…')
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
