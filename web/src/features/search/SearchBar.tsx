import { useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Place } from '../../api/types'
import { allowedMonths, monthLabel } from '../../domain/monthRange'
import { Button, Card, Field } from '../../design-system'
import PlaceCombobox from './PlaceCombobox'
import styles from './SearchBar.module.css'

export interface SearchBarProps {
  from: Place | null
  to: Place | null
  fromCode: string
  toCode: string | null
  month: string
  today: Date
  isSearching: boolean
  onSubmit: (next: { from: string; to: string; month: string }) => void
}

interface Endpoint {
  place: Place | null
  code: string | null
}

const SearchBar = ({
  from,
  to,
  fromCode,
  toCode,
  month,
  today,
  isSearching,
  onSubmit,
}: SearchBarProps): React.JSX.Element => {
  const [pickedOrigin, setOrigin] = useState<Endpoint | null>(null)
  const [pickedDestination, setDestination] = useState<Endpoint | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(month)
  const months = useMemo(() => allowedMonths(today), [today])

  const origin = pickedOrigin ?? { place: from, code: fromCode }
  const destination = pickedDestination ?? { place: to, code: toCode }

  const originCode = origin.code
  const destinationCode = destination.code
  const canSubmit =
    !isSearching && originCode !== null && destinationCode !== null && originCode !== destinationCode

  const handleSubmit = (): void => {
    if (originCode !== null && destinationCode !== null) {
      onSubmit({ from: originCode, to: destinationCode, month: selectedMonth })
    }
  }

  return (
    <Card padding="sm" className={styles['search']}>
      <PlaceCombobox
        label="Origen"
        selected={origin.place}
        fallbackCode={origin.code}
        onChange={(place) => setOrigin({ place, code: place.code })}
      />
      <PlaceCombobox
        label="Destino"
        selected={destination.place}
        fallbackCode={destination.code}
        onChange={(place) => setDestination({ place, code: place.code })}
      />
      <Field label="Mes">
        <select
          className={styles['month']}
          value={selectedMonth}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => setSelectedMonth(event.target.value)}
        >
          {months.map((value) => (
            <option key={value} value={value}>
              {monthLabel(value)}
            </option>
          ))}
        </select>
      </Field>
      <Button className={styles['go']} disabled={!canSubmit} onClick={handleSubmit}>
        Buscar
      </Button>
    </Card>
  )
}

export default SearchBar
