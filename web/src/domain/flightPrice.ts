import type { Flight } from '../api/types'
import { bagCost } from './bagCost'
import { convertUsd, priceIn } from './currency'
import type { CurrencyCode, FxRates } from './currency'

export interface PriceOptions {
  currency: CurrencyCode
  rates: FxRates | null
  withBag: boolean
}

export const displayPrice = (flight: Flight, { currency, rates, withBag }: PriceOptions): number | null => {
  if (!withBag) return priceIn(flight, currency, rates)
  const cost = bagCost(flight)
  if (cost.kind === 'unknown') return null
  return priceIn(flight, currency, rates, cost.kind === 'fee' ? cost.usd : 0)
}

export const bagFeeIn = (flight: Flight, { currency, rates }: PriceOptions): number | null => {
  const cost = bagCost(flight)
  return cost.kind === 'fee' ? convertUsd(cost.usd, flight, currency, rates) : null
}
