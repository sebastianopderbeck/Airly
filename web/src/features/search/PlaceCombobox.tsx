import { useState } from 'react'
import type { Place } from '../../api/types'
import { Combobox } from '../../design-system'
import usePlaceSearch from './usePlaceSearch'

export interface PlaceComboboxProps {
  label: string
  selected: Place | null
  fallbackCode: string | null
  onChange: (place: Place) => void
}

const placeKey = (place: Place): string => `${place.type}-${place.code}`
const placeLabel = (place: Place): string => `${place.name} · ${place.code}`

const PlaceCombobox = ({ label, selected, fallbackCode, onChange }: PlaceComboboxProps): React.JSX.Element => {
  const [typed, setTyped] = useState<string | null>(null)
  const { places, isLoading } = usePlaceSearch(typed ?? '')

  const committed = selected ? placeLabel(selected) : (fallbackCode ?? '')

  const handleSelect = (place: Place): void => {
    setTyped(null)
    onChange(place)
  }

  return (
    <div onBlur={() => setTyped(null)}>
      <Combobox<Place>
        label={label}
        items={places}
        getKey={placeKey}
        getLabel={placeLabel}
        inputValue={typed ?? committed}
        onInputChange={setTyped}
        onSelect={handleSelect}
        isLoading={isLoading}
        placeholder="Ciudad o aeropuerto"
      />
    </div>
  )
}

export default PlaceCombobox
