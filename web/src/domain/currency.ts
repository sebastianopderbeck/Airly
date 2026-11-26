import type { Flight } from '../api/types'
import { isArgentineDomestic } from './routeScope'

export type CurrencyCode = 'USD' | 'ARS'

export interface FxRates {
  tarjeta: number
  oficial: number
}

const CURRENCY_CODES: readonly string[] = ['USD', 'ARS']

const BASE_CURRENCY: CurrencyCode = 'USD'

export const CURRENCY_PREFIX: Record<CurrencyCode, string> = { USD: 'US$ ', ARS: '$ ' }

const amountFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0, useGrouping: 'always' })

export const isCurrencyCode = (value: string): value is CurrencyCode => CURRENCY_CODES.includes(value)

export const priceIn = (flight: Flight, currency: CurrencyCode, rates: FxRates | null): number => {
  if (currency === 'USD' || rates === null) return flight.price
  const rate = isArgentineDomestic(flight) ? rates.oficial : rates.tarjeta
  return Math.round(flight.price * rate)
}

export const formatPrice = (amount: number, currency: CurrencyCode): string =>
  `${CURRENCY_PREFIX[currency]}${amountFormat.format(amount).replace(/[\s  ]/g, ' ')}`

export const displayCurrency = (requested: CurrencyCode, rates: FxRates | null): CurrencyCode =>
  rates === null ? BASE_CURRENCY : requested

export const selectableCurrency = (requested: CurrencyCode, isFxUnavailable: boolean): CurrencyCode =>
  isFxUnavailable ? BASE_CURRENCY : requested
