import { CURRENCY_PREFIX, formatPrice } from './currency'
import type { CurrencyCode } from './currency'

export const COMPACT_PESOS_FROM = 1_000_000

const MILLIONS_SUFFIX = ' M'

const millionsFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

const formatMillions = (amount: number): string =>
  `${CURRENCY_PREFIX.ARS}${millionsFormat.format(amount / COMPACT_PESOS_FROM)}${MILLIONS_SUFFIX}`

export const formatCellPrice = (amount: number, currency: CurrencyCode): string =>
  currency === 'ARS' && amount >= COMPACT_PESOS_FROM ? formatMillions(amount) : formatPrice(amount, currency)
