import type { ApiErrorCode } from '../api/types'
import { isProviderBlocked } from './freshness'

export type MonthStatus = 'noRoute' | 'blocked' | 'failed' | 'loading' | 'ready'

export interface MonthStatusInput {
  hasRoute: boolean
  hasData: boolean
  isFetching: boolean
  errorCode: ApiErrorCode | null
}

export interface MonthNotice {
  icon: string
  title: string
  description?: string
  canRetry: boolean
}

const MONTH_NOTICES: ReadonlyMap<MonthStatus, MonthNotice> = new Map<MonthStatus, MonthNotice>([
  ['noRoute', { icon: '🧭', title: 'Elegí un destino para ver el mes', canRetry: false }],
  [
    'blocked',
    {
      icon: '🤖',
      title: 'Google pidió verificación y bloqueó la búsqueda',
      description: 'Esperá unos minutos y probá de nuevo.',
      canRetry: true,
    },
  ],
  ['failed', { icon: '⚠️', title: 'No pudimos traer los precios', canRetry: true }],
])

export const monthStatus = ({ hasRoute, hasData, isFetching, errorCode }: MonthStatusInput): MonthStatus => {
  if (!hasRoute) return 'noRoute'
  if (hasData) return 'ready'
  if (errorCode === null || isFetching) return 'loading'
  return isProviderBlocked(errorCode) ? 'blocked' : 'failed'
}

export const monthNotice = (status: MonthStatus): MonthNotice | null => MONTH_NOTICES.get(status) ?? null
