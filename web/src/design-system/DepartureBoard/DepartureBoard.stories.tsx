import type { Meta, StoryObj } from '@storybook/react-vite'
import DepartureBoard from './DepartureBoard'

const meta = {
  title: 'Design System/DepartureBoard',
  component: DepartureBoard,
  args: { from: 'BUE', to: 'MAD' },
} satisfies Meta<typeof DepartureBoard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const CustomLabel: Story = { args: { label: 'Cargando precios…' } }

export const NewYork: Story = { args: { from: 'MAD', to: 'NYC' } }
