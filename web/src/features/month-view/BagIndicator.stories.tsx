import type { Meta, StoryObj } from '@storybook/react-vite'
import { bagIndicator } from '../../domain/bagIndicator'
import type { BagIndicatorView } from '../../domain/bagIndicator'
import BagIndicator from './BagIndicator'
import BagLegend from './BagLegend'

const INCLUDED = bagIndicator({ kind: 'included' }, 'included', false, null, 'intercontinental')
const FEE = bagIndicator({ kind: 'fee', usd: 70, isMinimum: false }, 'notIncluded', true, 'US$ 70', 'intercontinental')
const MINIMUM_FEE = bagIndicator({ kind: 'fee', usd: 35, isMinimum: true }, 'notIncluded', false, 'US$ 35', 'regional')
const GENERIC = bagIndicator({ kind: 'generic', usd: 60 }, 'unknown', false, 'US$ 60', 'intercontinental')
const NOT_INCLUDED = bagIndicator({ kind: 'unknown' }, 'notIncluded', false, null, 'regional')
const UNKNOWN = bagIndicator({ kind: 'unknown' }, 'unknown', false, null, 'regional')

const ALL_BAGS: readonly BagIndicatorView[] = [INCLUDED, FEE, GENERIC, NOT_INCLUDED, UNKNOWN]

const meta = {
  title: 'Month View/BagIndicator',
  component: BagIndicator,
  decorators: [
    (Story) => (
      <div style={{ padding: '72px 160px' }}>
        <Story />
      </div>
    ),
  ],
  args: { bag: INCLUDED },
} satisfies Meta<typeof BagIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Included: Story = {}

export const Fee: Story = { args: { bag: FEE } }

export const MinimumFee: Story = { args: { bag: MINIMUM_FEE } }

export const GenericEstimate: Story = { args: { bag: GENERIC } }

export const NotIncluded: Story = { args: { bag: NOT_INCLUDED } }

export const Unknown: Story = { args: { bag: UNKNOWN } }

export const AllCasesWithLegend: Story = {
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        {ALL_BAGS.map((bag) => (
          <BagIndicator key={bag.kind} bag={bag} />
        ))}
      </div>
      <BagLegend />
    </div>
  ),
}
