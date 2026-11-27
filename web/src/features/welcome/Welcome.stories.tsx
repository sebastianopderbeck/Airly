import type { Meta, StoryObj } from '@storybook/react-vite'
import Welcome from './Welcome'

const meta = {
  title: 'Welcome/Welcome',
  component: Welcome,
  args: { origin: 'BUE', onPick: () => undefined },
} satisfies Meta<typeof Welcome>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const OriginInList: Story = { args: { origin: 'MAD' } }
