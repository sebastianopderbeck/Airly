import type { Meta, StoryObj } from '@storybook/react-vite'
import Badge from './Badge'

const meta = {
  title: 'Design System/Badge',
  component: Badge,
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Positive: Story = { args: { tone: 'positive', children: 'Valija incluida · est.' } }

export const Negative: Story = { args: { tone: 'negative', children: 'Sin valija · est.' } }

export const Warning: Story = { args: { tone: 'warning', children: 'Autotransferencia' } }

export const Neutral: Story = { args: { tone: 'neutral', children: 'Valija: sin dato · est.' } }
