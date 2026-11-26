import { Button } from '../../design-system'
import { adjacentMonth, monthLabel } from '../../domain/monthRange'
import styles from './MonthNavigator.module.css'

export interface MonthNavigatorProps {
  month: string
  today: Date
  onChange: (month: string, direction: 1 | -1) => void
}

const MonthNavigator = ({ month, today, onChange }: MonthNavigatorProps): React.JSX.Element => {
  const previous = adjacentMonth(month, -1, today)
  const next = adjacentMonth(month, 1, today)

  const goTo = (target: string | null, direction: 1 | -1) => (): void => {
    if (target !== null) onChange(target, direction)
  }

  return (
    <div className={styles['navigator']}>
      <Button
        variant="icon"
        size="sm"
        aria-label="Mes anterior"
        disabled={previous === null}
        onClick={goTo(previous, -1)}
      >
        ‹
      </Button>
      <h2 className={styles['label']}>{monthLabel(month)}</h2>
      <Button variant="icon" size="sm" aria-label="Mes siguiente" disabled={next === null} onClick={goTo(next, 1)}>
        ›
      </Button>
    </div>
  )
}

export default MonthNavigator
