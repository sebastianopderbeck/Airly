import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { MotionConfig } from 'motion/react'
import type { Flight } from '../../api/types'
import { Button } from '../../design-system'
import type { DaySummary } from '../../domain/monthPrices'
import { makeFlight } from '../../test/fixtures'
import DayPanel from './DayPanel'

interface PanelDemoProps {
  flightCount: number
  state: DaySummary['state']
  hasSelection: boolean
}

const FIRST_DATE = '2027-03-06'
const SECOND_DATE = '2027-03-07'
const CHEAPEST_PRICE = 520
const PRICE_STEP = 18

const flightsFor = (date: string, count: number): Flight[] =>
  Array.from({ length: count }, (_, index) =>
    makeFlight({
      id: `${date}-${index}`,
      price: CHEAPEST_PRICE + index * PRICE_STEP,
      durationMinutes: 1000 + ((index * 7) % 6) * 90,
      stops: index % 3 === 0 ? 0 : 1,
      layovers: index % 3 === 0 ? [] : [{ airport: 'GRU', durationMinutes: 135 }],
      selfTransfer: index % 5 === 4,
    }),
  )

const summaryFor = (date: string, state: DaySummary['state'], count: number): DaySummary => {
  const flights = state === 'ok' ? flightsFor(date, count) : []
  return { date, state, minPrice: flights[0]?.price ?? null, flights, unpricedFlights: [] }
}

const PanelDemo = ({ flightCount, state, hasSelection }: PanelDemoProps): React.JSX.Element => {
  const [date, setDate] = useState(FIRST_DATE)
  const summary = hasSelection ? summaryFor(date, state, flightCount) : null

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ maxWidth: 360 }}>
        <DayPanel summary={summary} withBag={false} currency="USD" rates={null} />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setDate((current) => (current === FIRST_DATE ? SECOND_DATE : FIRST_DATE))}
        >
          Cambiar de día
        </Button>
      </div>
    </MotionConfig>
  )
}

const meta = {
  title: 'Month View/DayPanel',
  component: PanelDemo,
  args: { flightCount: 3, state: 'ok', hasSelection: true },
  argTypes: {
    flightCount: { control: { type: 'number', min: 1, max: 30 } },
    state: { control: 'select', options: ['ok', 'none', 'error', 'past'] },
    hasSelection: { control: 'boolean' },
  },
} satisfies Meta<typeof PanelDemo>

export default meta
type Story = StoryObj<typeof meta>

export const Flights: Story = {}

export const ManyFlights: Story = { args: { flightCount: 13 } }

export const Empty: Story = { args: { state: 'none' } }

export const Failed: Story = { args: { state: 'error' } }

export const NothingSelected: Story = { args: { hasSelection: false } }
