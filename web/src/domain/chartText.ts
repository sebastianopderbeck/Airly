import { formatPrice } from './currency'
import type { CurrencyCode } from './currency'
import { formatDayTitle } from './flightText'
import type { MonthStats } from './monthStats'

const SEPARATOR = ' · '
const CHEAPEST_MARK = '★ '

export const chartFlagLabel = (price: number, currency: CurrencyCode, isCheapest: boolean): string =>
  `${isCheapest ? CHEAPEST_MARK : ''}${formatPrice(price, currency)}`

export const barTooltip = (date: string, price: number, currency: CurrencyCode): string =>
  `${formatPrice(price, currency)}${SEPARATOR}${formatDayTitle(date)}`

export const statsSummary = (stats: MonthStats, currency: CurrencyCode): string =>
  [
    `Mín ${formatPrice(stats.min, currency)}`,
    `Promedio ${formatPrice(stats.average, currency)}`,
    `Máx ${formatPrice(stats.max, currency)}`,
  ].join(SEPARATOR)

export const DAY_MARKS_LEGEND = '★ día más barato · ⚖ día con el vuelo más justo'
