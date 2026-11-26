import { useCallback, useMemo } from 'react'
import type { DayResult, Flight, MonthResponse } from '../../api/types'
import { priceIn } from '../../domain/currency'
import type { CurrencyCode, FxRates } from '../../domain/currency'
import type { FlightFilters } from '../../domain/flightFilters'
import { monthOverview } from '../../domain/monthOverview'
import type { MonthOverview } from '../../domain/monthOverview'

export interface MonthSummaryInput {
  data: MonthResponse | undefined
  filters: FlightFilters
  currency: CurrencyCode
  rates: FxRates | null
}

export interface MonthSummary extends MonthOverview {
  toPrice: (flight: Flight) => number
}

const NO_DAYS: readonly DayResult[] = []

const useMonthSummary = ({ data, filters, currency, rates }: MonthSummaryInput): MonthSummary => {
  const { stops, bagIncluded } = filters
  const toPrice = useCallback((flight: Flight) => priceIn(flight, currency, rates), [currency, rates])

  return useMemo(
    () => ({ ...monthOverview(data?.days ?? NO_DAYS, { stops, bagIncluded }, toPrice), toPrice }),
    [data, stops, bagIncluded, toPrice],
  )
}

export default useMonthSummary
