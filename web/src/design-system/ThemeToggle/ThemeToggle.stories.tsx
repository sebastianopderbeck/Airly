import type { Meta, StoryObj } from '@storybook/react-vite'
import ThemeToggle from './ThemeToggle'

const meta = {
  title: 'Design System/ThemeToggle',
  component: ThemeToggle,
  args: { onToggle: () => undefined },
} satisfies Meta<typeof ThemeToggle>

export default meta
type Story = StoryObj<typeof meta>

export const Light: Story = { args: { theme: 'light' } }

export const Dark: Story = { args: { theme: 'dark' } }
