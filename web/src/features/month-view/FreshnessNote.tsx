import useNow from '../../app/useNow'
import { Button } from '../../design-system'
import { STALE_PRICES_NOTICE, formatFreshness } from '../../domain/freshness'
import styles from './FreshnessNote.module.css'

export interface FreshnessNoteProps {
  fetchedAt: string | null
  stale: boolean
  isRefreshing: boolean
  onRefresh: () => void
}

const CLOCK_TICK_MS = 60_000

const FreshnessNote = ({ fetchedAt, stale, isRefreshing, onRefresh }: FreshnessNoteProps): React.JSX.Element | null => {
  const now = useNow(CLOCK_TICK_MS)
  const age = formatFreshness(fetchedAt, now)

  if (age === null && !stale) return null

  const ageLine =
    age === null ? null : (
      <p className={styles['line']}>
        {`${age} · `}
        <Button variant="ghost" size="sm" className={styles['refresh']} disabled={isRefreshing} onClick={onRefresh}>
          {isRefreshing ? 'Actualizando…' : 'Actualizar'}
        </Button>
      </p>
    )
  const staleLine = stale ? (
    <p role="status" className={styles['warning']}>
      {STALE_PRICES_NOTICE}
    </p>
  ) : null

  return (
    <div className={styles['note']}>
      {ageLine}
      {staleLine}
    </div>
  )
}

export default FreshnessNote
