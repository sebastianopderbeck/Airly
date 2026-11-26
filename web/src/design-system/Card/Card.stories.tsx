import type { Meta, StoryObj } from '@storybook/react-vite'
import Card from './Card'

const meta = {
  title: 'Design System/Card',
  component: Card,
  args: { children: 'Contenido de la tarjeta' },
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Medium: Story = { args: { padding: 'md' } }

export const Small: Story = { args: { padding: 'sm' } }
