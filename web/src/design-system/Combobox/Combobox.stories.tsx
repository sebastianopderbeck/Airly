import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import Combobox from './Combobox'

interface City {
  code: string
  name: string
}

const cities: readonly City[] = [
  { code: 'MAD', name: 'Madrid' },
  { code: 'AGP', name: 'Málaga' },
  { code: 'BCN', name: 'Barcelona' },
]

interface DemoProps {
  isLoading?: boolean
}

const Demo = ({ isLoading = false }: DemoProps): React.JSX.Element => {
  const [inputValue, setInputValue] = useState('')
  return (
    <Combobox<City>
      label="Destino"
      placeholder="Ciudad o aeropuerto"
      items={cities}
      getKey={(city) => city.code}
      getLabel={(city) => city.name}
      inputValue={inputValue}
      onInputChange={setInputValue}
      onSelect={(city) => setInputValue(city.name)}
      isLoading={isLoading}
    />
  )
}

const meta = {
  title: 'Design System/Combobox',
  component: Demo,
} satisfies Meta<typeof Demo>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Loading: Story = { args: { isLoading: true } }
