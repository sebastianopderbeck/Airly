import { ToggleChip } from '../../design-system'
import type { FlightFilters } from '../../domain/flightFilters'
import type { StopsFilter } from '../../domain/stopsFilter'
import styles from './FiltersBar.module.css'

export interface FiltersBarProps {
  filters: FlightFilters
  onChange: (filters: FlightFilters) => void
}

interface StopsOption {
  value: StopsFilter
  label: string
}

const STOPS_OPTIONS: readonly StopsOption[] = [
  { value: 'direct', label: 'Directo' },
  { value: 'upToOne', label: 'Hasta 1 escala' },
]

const FiltersBar = ({ filters, onChange }: FiltersBarProps): React.JSX.Element => {
  const stopsChips = STOPS_OPTIONS.map((option) => ({ ...option, checked: option.value === filters.stops }))

  return (
    <div className={styles['filters']}>
      <div role="radiogroup" aria-label="Escalas" className={styles['group']}>
        {stopsChips.map((chip) => (
          <ToggleChip
            key={chip.value}
            role="radio"
            checked={chip.checked}
            onClick={() => onChange({ ...filters, stops: chip.value })}
          >
            {chip.label}
          </ToggleChip>
        ))}
      </div>
      <ToggleChip
        role="switch"
        checked={filters.bagIncluded}
        onClick={() => onChange({ ...filters, bagIncluded: !filters.bagIncluded })}
      >
        🧳 Valija incluida (est.)
      </ToggleChip>
    </div>
  )
}

export default FiltersBar
