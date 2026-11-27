import { useMemo } from 'react'
import type { ChangeEvent } from 'react'
import { allowedMonths, monthLabel } from '../../domain/monthRange'
import { draftSearch, placeDraft } from '../../domain/searchDraft'
import type { DraftPatch, SearchDraft, SearchRequest } from '../../domain/searchDraft'
import { Button, Card, Field } from '../../design-system'
import PlaceCombobox from './PlaceCombobox'
import styles from './SearchBar.module.css'

export interface SearchBarProps {
  draft: SearchDraft
  today: Date
  isSearching: boolean
  onDraftChange: (patch: DraftPatch) => void
  onSubmit: (request: SearchRequest) => void
}

const SearchBar = ({ draft, today, isSearching, onDraftChange, onSubmit }: SearchBarProps): React.JSX.Element => {
  const months = useMemo(() => allowedMonths(today), [today])
  const request = draftSearch(draft)
  const canSubmit = !isSearching && request !== null

  const handleSubmit = (): void => {
    if (request !== null) onSubmit(request)
  }

  return (
    <Card padding="sm" className={styles['search']}>
      <PlaceCombobox
        label="Origen"
        selected={draft.origin.place}
        fallbackCode={draft.origin.code}
        onChange={(place) => onDraftChange({ origin: placeDraft(place) })}
      />
      <PlaceCombobox
        label="Destino"
        selected={draft.destination?.place ?? null}
        fallbackCode={draft.destination?.code ?? null}
        onChange={(place) => onDraftChange({ destination: placeDraft(place) })}
      />
      <Field label="Mes">
        <select
          className={styles['month']}
          value={draft.month}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => onDraftChange({ month: event.target.value })}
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
