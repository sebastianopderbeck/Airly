import type { Meta, StoryObj } from '@storybook/react-vite'
import Button from '../Button/Button'
import Card from '../Card/Card'
import Tooltip from './Tooltip'

const meta = {
  title: 'Design System/Tooltip',
  component: Tooltip,
  decorators: [
    (Story) => (
      <div style={{ padding: '96px 160px' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    content: 'Se muestra con el mouse o con el teclado',
    children: <Button variant="secondary">Pasá el mouse o enfocá</Button>,
  },
} satisfies Meta<typeof Tooltip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const TwoLines: Story = {
  args: {
    content: (
      <>
        <strong style={{ display: 'block' }}>Valija +US$ 70</strong>
        <span>Tarifa publicada por la aerolínea · est.</span>
      </>
    ),
  },
}

export const KeptInsideAClippedBox: Story = {
  render: (args) => (
    <Card style={{ width: 240, overflow: 'hidden', paddingTop: 72 }}>
      <Tooltip {...args}>
        <Button variant="secondary" size="sm">
          Borde
        </Button>
      </Tooltip>
    </Card>
  ),
  args: { content: 'El globo se corre para no salirse de la tarjeta que lo recorta' },
}
