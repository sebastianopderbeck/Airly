import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import Button from '../Button/Button'
import AnimatedPrice from './AnimatedPrice'

const meta = {
  title: 'Design System/AnimatedPrice',
  component: AnimatedPrice,
  args: { value: 520, format: (n: number) => `US$ ${n}` },
} satisfies Meta<typeof AnimatedPrice>

export default meta
type Story = StoryObj<typeof meta>

const PRICES = [520, 310, 745, 180]

const Cycling = ({ fromRatio }: { fromRatio?: number }): React.JSX.Element => {
  const [index, setIndex] = useState(0)
  const price = PRICES[index % PRICES.length] ?? null

  return (
    <>
      <AnimatedPrice value={price} format={(n) => `US$ ${n}`} fromRatio={fromRatio} />
      <Button onClick={() => setIndex((current) => current + 1)}>Cambiar valor</Button>
    </>
  )
}

export const Default: Story = {}

export const Empty: Story = { args: { value: null } }

export const ChangingValue: Story = { render: () => <Cycling /> }

export const EntryCascade: Story = { render: () => <Cycling fromRatio={0.6} /> }
