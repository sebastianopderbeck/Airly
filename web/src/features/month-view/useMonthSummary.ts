import { useCallback, useMemo } from 'react'
import type { DayResult, Flight, MonthResponse } from '../../api/types'
import type { CurrencyCode, FxRates } from '../../domain/currency'
import type { FlightFilters } from '../../domain/flightFilters'
import { bagFeeIn, displayPrice } from '../../domain/flightPrice'
import { monthOverview } from '../../domain/monthOverview'
import type { MonthOverview } from '../../domain/monthOverview'

export interface MonthSummaryInput {
  data: MonthResponse | undefined
  filters: FlightFilters
  currency: CurrencyCode
  rates: FxRates | null
}

export interface MonthSummary extends MonthOverview {
  toPrice: (flight: Flight) => number | null
  toFee: (flight: Flight) => number | null
}

const NO_DAYS: readonly DayResult[] = []

const useMonthSummary = ({ data, filters, currency, rates }: MonthSummaryInput): MonthSummary => {
  const { stops, withBag } = filters
  const toPrice = useCallback(
    (flight: Flight) => displayPrice(flight, { currency, rates, withBag }),
    [currency, rates, withBag],
  )
  const toFee = useCallback(
    (flight: Flight) => bagFeeIn(flight, { currency, rates, withBag }),
    [currency, rates, withBag],
  )

  return useMemo(
    () => ({ ...monthOverview(data?.days ?? NO_DAYS, { stops, withBag }, toPrice), toPrice, toFee }),
    [data, stops, withBag, toPrice, toFee],
  )
}

export default useMonthSummary
