import type { Meta, StoryObj } from '@storybook/react-vite'
import Badge from './Badge'

const meta = {
  title: 'Design System/Badge',
  component: Badge,
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Positive: Story = { args: { tone: 'positive', children: 'Etiqueta positiva' } }

export const Negative: Story = { args: { tone: 'negative', children: 'Etiqueta negativa' } }

export const Warning: Story = { args: { tone: 'warning', children: 'Autotransferencia' } }

export const Neutral: Story = { args: { tone: 'neutral', children: 'Etiqueta neutra' } }
