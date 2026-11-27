import type { Meta, StoryObj } from '@storybook/react-vite'
import Skeleton from './Skeleton'

const meta = {
  title: 'Design System/Skeleton',
  component: Skeleton,
  render: (args) => (
    <div style={{ width: 96, height: 56 }}>
      <Skeleton {...args} className="" />
    </div>
  ),
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
