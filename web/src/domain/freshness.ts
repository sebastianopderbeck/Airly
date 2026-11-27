import type { ApiErrorCode } from '../api/types'

const MS_PER_MINUTE = 60_000
const MINUTES_PER_HOUR = 60
const BLOCKED_CODE: ApiErrorCode = 'PROVIDER_BLOCKED'

export const STALE_PRICES_NOTICE = 'Google bloqueó la búsqueda; mostrando precios guardados'

export const REFRESH_FAILED_NOTICE = 'No se pudo actualizar; mostrando precios guardados'

export const isProviderBlocked = (errorCode: ApiErrorCode | null): boolean => errorCode === BLOCKED_CODE

export const formatFreshness = (fetchedAt: string | null, now: Date): string | null => {
  if (fetchedAt === null) return null
  const minutes = Math.floor((now.getTime() - new Date(fetchedAt).getTime()) / MS_PER_MINUTE)
  if (minutes < 1) return 'Precios recién actualizados'
  if (minutes < MINUTES_PER_HOUR) return `Precios de hace ${minutes} min`
  return `Precios de hace ${Math.floor(minutes / MINUTES_PER_HOUR)} h`
}

export const freshnessNotice = (stale: boolean, refreshError: ApiErrorCode | null): string | null => {
  if (refreshError !== null) return isProviderBlocked(refreshError) ? STALE_PRICES_NOTICE : REFRESH_FAILED_NOTICE
  return stale ? STALE_PRICES_NOTICE : null
}
