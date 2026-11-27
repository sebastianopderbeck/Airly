import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import SegmentedControl from './SegmentedControl'
import type { SegmentedControlProps } from './SegmentedControl'

type View = 'calendar' | 'chart'
type Currency = 'usd' | 'ars'

const viewOptions = [
  { value: 'calendar', label: 'Calendario' },
  { value: 'chart', label: 'Gráfico' },
] as const

const currencyOptions = [
  { value: 'usd', label: 'US$' },
  { value: 'ars', label: '$', disabled: true, title: 'Sin cotización disponible' },
] as const

const ViewControl = (args: SegmentedControlProps<View>): React.JSX.Element => {
  const [value, setValue] = useState<View>(args.value)
  return <SegmentedControl<View> {...args} value={value} onChange={setValue} />
}

const CurrencyControl = (args: SegmentedControlProps<Currency>): React.JSX.Element => {
  const [value, setValue] = useState<Currency>(args.value)
  return <SegmentedControl<Currency> {...args} value={value} onChange={setValue} />
}

const meta = {
  title: 'Design System/SegmentedControl',
  component: ViewControl,
  args: { options: viewOptions, value: 'calendar', onChange: () => undefined, ariaLabel: 'Vista' },
} satisfies Meta<typeof ViewControl>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Small: Story = { args: { size: 'sm' } }

export const WithDisabledOption: Story = {
  render: () => (
    <CurrencyControl options={currencyOptions} value="usd" onChange={() => undefined} ariaLabel="Moneda" />
  ),
}
