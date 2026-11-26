import type { Meta, StoryObj } from '@storybook/react-vite'
import ToggleChip from './ToggleChip'

const meta = {
  title: 'Design System/ToggleChip',
  component: ToggleChip,
  args: { onClick: () => undefined, role: 'switch', children: 'Directo', checked: false },
} satisfies Meta<typeof ToggleChip>

export default meta
type Story = StoryObj<typeof meta>

export const Off: Story = {}

export const On: Story = { args: { checked: true } }

export const Radio: Story = { args: { role: 'radio', checked: true, children: 'Hasta 1 escala' } }
