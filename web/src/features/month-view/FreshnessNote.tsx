import type { ApiErrorCode } from '../../api/types'
import useNow from '../../hooks/useNow'
import { Button } from '../../design-system'
import { formatFreshness, freshnessNotice } from '../../domain/freshness'
import styles from './FreshnessNote.module.css'

export interface FreshnessNoteProps {
  fetchedAt: string | null
  stale: boolean
  refreshError: ApiErrorCode | null
  isRefreshing: boolean
  onRefresh: () => void
}

const CLOCK_TICK_MS = 60_000

const FreshnessNote = ({
  fetchedAt,
  stale,
  refreshError,
  isRefreshing,
  onRefresh,
}: FreshnessNoteProps): React.JSX.Element | null => {
  const now = useNow(CLOCK_TICK_MS)
  const age = formatFreshness(fetchedAt, now)
  const notice = freshnessNotice(stale, refreshError)

  if (age === null && notice === null) return null

  const ageLine =
    age === null ? null : (
      <p className={styles['line']}>
        {`${age} · `}
        <Button variant="ghost" size="sm" className={styles['refresh']} disabled={isRefreshing} onClick={onRefresh}>
          {isRefreshing ? 'Actualizando…' : 'Actualizar'}
        </Button>
      </p>
    )
  const noticeLine =
    notice === null ? null : (
      <p role="status" className={styles['warning']}>
        {notice}
      </p>
    )

  return (
    <div className={styles['note']}>
      {ageLine}
      {noticeLine}
    </div>
  )
}

export default FreshnessNote
