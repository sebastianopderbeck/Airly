import type { Meta, StoryObj } from '@storybook/react-vite'
import Field from './Field'

const meta = {
  title: 'Design System/Field',
  component: Field,
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const WithInput: Story = {
  args: { label: 'Fecha', children: <input type="date" /> },
}
