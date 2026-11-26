import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchFx } from '../../api/client'
import type { ApiError } from '../../api/client'
import type { FxResponse } from '../../api/types'
import type { FxRates } from '../../domain/currency'
import { fxRatesFrom, fxUpdatedAt } from '../../domain/fxQuote'

export interface FxState {
  rates: FxRates | null
  updatedAt: string | null
  isUnavailable: boolean
}

const FX_STALE_TIME_MS = 60 * 60 * 1000

const useFx = (enabled: boolean): FxState => {
  const { data, isError } = useQuery<FxResponse, ApiError>({
    queryKey: ['fx'],
    queryFn: () => fetchFx(),
    staleTime: FX_STALE_TIME_MS,
    retry: false,
    enabled,
  })

  return useMemo(
    () => ({
      rates: data === undefined ? null : fxRatesFrom(data),
      updatedAt: data === undefined ? null : fxUpdatedAt(data),
      isUnavailable: isError && data === undefined,
    }),
    [data, isError],
  )
}

export default useFx
