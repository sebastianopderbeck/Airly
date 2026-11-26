import type { Meta, StoryObj } from '@storybook/react-vite'
import PlaneLoader from './PlaneLoader'

const meta = {
  title: 'Design System/PlaneLoader',
  component: PlaneLoader,
} satisfies Meta<typeof PlaneLoader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const CustomLabel: Story = { args: { label: 'Cargando precios…' } }
