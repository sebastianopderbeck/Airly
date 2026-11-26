import { useCallback, useState } from 'react'
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { errorCodeOf, fetchMonth } from '../../api/client'
import type { ApiError } from '../../api/client'
import type { ApiErrorCode, MonthResponse } from '../../api/types'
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
  refreshError: ApiErrorCode | null
}

interface RefreshAttempt {
  id: string
  dataVersion: number
  isPending: boolean
  errorCode: ApiErrorCode | null
}

type MonthQueryKey = readonly ['month', string, string | null, string]

const monthQueryKey = (from: string, to: string | null, month: string): MonthQueryKey => ['month', from, to, month]

const keyId = (from: string, to: string | null, month: string): string => monthQueryKey(from, to, month).join('|')

const useMonthFlights = ({ from, to, month }: MonthFlightsParams): MonthFlights => {
  const queryClient = useQueryClient()
  const [attempt, setAttempt] = useState<RefreshAttempt | null>(null)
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
    const settle = (errorCode: ApiErrorCode | null): void =>
      setAttempt((current) => (current?.id === id ? { ...current, isPending: false, errorCode } : current))
    const dataVersion = queryClient.getQueryState(queryKey)?.dataUpdatedAt ?? 0
    setAttempt({ id, dataVersion, isPending: true, errorCode: null })
    try {
      queryClient.setQueryData(queryKey, await fetchMonth({ origin: from, destination, month, refresh: true }))
      settle(null)
    } catch (error) {
      settle(errorCodeOf(error))
    }
  }, [destination, from, month, queryClient, to])

  const current = attempt?.id === keyId(from, to, month) ? attempt : null
  const failedOnShownData = current !== null && !current.isPending && current.dataVersion === query.dataUpdatedAt

  return {
    query,
    refresh,
    isRefreshing: current?.isPending ?? false,
    refreshError: failedOnShownData ? current.errorCode : null,
  }
}

export default useMonthFlights
