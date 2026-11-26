import type { Meta, StoryObj } from '@storybook/react-vite'
import Button from '../Button/Button'
import EmptyState from './EmptyState'

const meta = {
  title: 'Design System/EmptyState',
  component: EmptyState,
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const TitleOnly: Story = { args: { title: 'Elegí un destino para ver el mes' } }

export const Complete: Story = {
  args: {
    icon: '✈',
    title: 'No hay vuelos con estos filtros este día.',
    description: 'Probá con otro día o sacá un filtro.',
    action: <Button variant="secondary">Buscar</Button>,
  },
}
