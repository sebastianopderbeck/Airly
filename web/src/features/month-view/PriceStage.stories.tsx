import { useMemo, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { MotionConfig } from 'motion/react'
import type { DayResult } from '../../api/types'
import { Button, Card } from '../../design-system'
import { monthFairestDate } from '../../domain/fairness'
import { DEFAULT_FILTERS } from '../../domain/flightFilters'
import { cheapestDay, summarizeMonth } from '../../domain/monthPrices'
import type { DaySummary } from '../../domain/monthPrices'
import { monthGrid } from '../../domain/monthRange'
import { levelThresholds } from '../../domain/priceLevel'
import type { ViewMode } from '../../domain/searchState'
import { makeDay, makeFlight } from '../../test/fixtures'
import PriceStage from './PriceStage'

interface StageDemoProps {
  month: string
  view: ViewMode
  isLoading: boolean
}

interface ShownState {
  month: string
  isLoading: boolean
  direction: 1 | -1
  dataVersion: number
}

const TODAY = '2026-11-26'
const MONTHS = ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04']
const BASE_PRICES = [
  612, 598, 655, 701, 540, 520, 689, 630, 575, 560, 612, 744, 802, 690, 548, 533, 590, 615, 700, 760, 812, 580,
  566, 602, 640, 688, 745, 790, 610, 595, 640,
]
const ERROR_CYCLE = 13
const ERROR_PHASE = 7
const EMPTY_CYCLE = 11
const EMPTY_PHASE = 4

const dayResultFor = (date: string, index: number, seed: number): DayResult => {
  if (date < TODAY) return makeDay({ date, status: 'past', fetchedAt: null, flights: [] })
  if ((index + seed) % ERROR_CYCLE === ERROR_PHASE) return makeDay({ date, status: 'error', flights: [] })
  if ((index + seed) % EMPTY_CYCLE === EMPTY_PHASE) return makeDay({ date, status: 'empty', flights: [] })
  const price = BASE_PRICES[(index + seed) % BASE_PRICES.length] ?? 0
  return makeDay({ date, flights: [makeFlight({ id: `demo-${date}`, price })] })
}

const monthSummaries = (month: string): DaySummary[] => {
  const seed = Number(month.slice(5))
  const days = monthGrid(month).map((cell, index) => dayResultFor(cell.date, index, seed))
  return summarizeMonth(days, DEFAULT_FILTERS, (flight) => flight.price)
}

const StageDemo = ({ month, view, isLoading }: StageDemoProps): React.JSX.Element => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [shown, setShown] = useState<ShownState>({ month, isLoading, direction: 1, dataVersion: 1 })

  if (shown.month !== month || shown.isLoading !== isLoading) {
    setShown({
      month,
      isLoading,
      direction: month < shown.month ? -1 : 1,
      dataVersion: shown.dataVersion + 1,
    })
  }

  const summaries = useMemo(() => (isLoading ? [] : monthSummaries(month)), [isLoading, month])
  const prices = summaries.flatMap((summary) => (summary.minPrice === null ? [] : [summary.minPrice]))
  const range = prices.length === 0 ? null : { min: Math.min(...prices), max: Math.max(...prices) }
  const cheapest = cheapestDay(summaries)
  const fairestDate = monthFairestDate(summaries, (flight) => flight.price)
  const selected = selectedDate?.startsWith(month) ? selectedDate : (cheapest?.date ?? null)

  return (
    <MotionConfig reducedMotion="user">
      <Card style={{ maxWidth: 640 }}>
        <PriceStage
          month={month}
          summaries={summaries}
          thresholds={levelThresholds(prices)}
          range={range}
          cheapestDate={cheapest?.date ?? null}
          fairestDate={fairestDate}
          selectedDate={selected}
          view={view}
          currency="USD"
          routeCodes={{ from: 'BUE', to: 'MAD' }}
          isLoading={isLoading}
          direction={shown.direction}
          dataVersion={shown.dataVersion}
          onSelect={setSelectedDate}
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShown((current) => ({ ...current, dataVersion: current.dataVersion + 1 }))}
        >
          Repetir cascada
        </Button>
      </Card>
    </MotionConfig>
  )
}

const meta = {
  title: 'Month View/PriceStage',
  component: StageDemo,
  args: { month: '2027-03', view: 'calendar', isLoading: false },
  argTypes: {
    month: { control: 'select', options: MONTHS },
    view: { control: 'inline-radio', options: ['calendar', 'chart'] },
    isLoading: { control: 'boolean' },
  },
} satisfies Meta<typeof StageDemo>

export default meta
type Story = StoryObj<typeof meta>

export const Calendar: Story = {}

export const Chart: Story = { args: { view: 'chart' } }

export const Loading: Story = { args: { isLoading: true } }

export const CurrentMonthWithPastDays: Story = { args: { month: '2026-11' } }
