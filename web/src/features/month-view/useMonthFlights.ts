import { useCallback, useState } from 'react'
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { errorCodeOf, fetchMonth } from '../../api/client'
import type { ApiError } from '../../api/client'
import type { MonthResponse } from '../../api/types'
import { afterFailedRefresh } from '../../domain/freshness'
import { searchableDestination } from '../../domain/searchState'

export interface MonthFlightsParams {
  from: string
  to: string | null
  month: string
}

export interface MonthFlights {
  query: UseQueryResult<MonthResponse, ApiError>
  refresh: () => Promise<void>
  isRefreshing: boolean
}

type MonthQueryKey = readonly ['month', string, string | null, string]

const monthQueryKey = (from: string, to: string | null, month: string): MonthQueryKey => ['month', from, to, month]

const keyId = (from: string, to: string | null, month: string): string => monthQueryKey(from, to, month).join('|')

const useMonthFlights = ({ from, to, month }: MonthFlightsParams): MonthFlights => {
  const queryClient = useQueryClient()
  const [refreshingId, setRefreshingId] = useState<string | null>(null)
  const destination = searchableDestination(from, to)

  const query = useQuery<MonthResponse, ApiError>({
    queryKey: monthQueryKey(from, to, month),
    queryFn: destination === null ? skipToken : () => fetchMonth({ origin: from, destination, month }),
    retry: false,
  })

  const refresh = useCallback(async (): Promise<void> => {
    if (destination === null) return
    const queryKey = monthQueryKey(from, to, month)
    const id = keyId(from, to, month)
    setRefreshingId(id)
    try {
      queryClient.setQueryData(queryKey, await fetchMonth({ origin: from, destination, month, refresh: true }))
    } catch (error) {
      queryClient.setQueryData<MonthResponse>(queryKey, (current) =>
        current === undefined ? current : afterFailedRefresh(current, errorCodeOf(error)),
      )
    } finally {
      setRefreshingId((current) => (current === id ? null : current))
    }
  }, [destination, from, month, queryClient, to])

  return { query, refresh, isRefreshing: refreshingId === keyId(from, to, month) }
}

export default useMonthFlights
