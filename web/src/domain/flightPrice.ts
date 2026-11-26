import type { Flight } from '../api/types'
import { bagCost } from './bagCost'
import { BAG_FEES } from './bagFees'
import type { BagFee } from './bagFees'
import { BAGGAGE_POLICIES } from './baggagePolicy'
import type { BaggagePolicy } from './baggagePolicy'
import { priceIn } from './currency'
import type { CurrencyCode, FxRates } from './currency'

export interface PriceOptions {
  currency: CurrencyCode
  rates: FxRates | null
  withBag: boolean
}

export const displayPrice = (
  flight: Flight,
  { currency, rates, withBag }: PriceOptions,
  policies: ReadonlyMap<string, BaggagePolicy> = BAGGAGE_POLICIES,
  fees: ReadonlyMap<string, BagFee> = BAG_FEES,
): number | null => {
  if (!withBag) return priceIn(flight, currency, rates)
  const cost = bagCost(flight, policies, fees)
  if (cost.kind === 'unknown') return null
  return priceIn(flight, currency, rates, cost.kind === 'included' ? 0 : cost.usd)
}
