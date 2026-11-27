import type { ApiErrorCode, FxResponse, MonthResponse, Place } from './types'

const KNOWN_CODES: readonly ApiErrorCode[] = [
  'UNKNOWN_PLACE',
  'INVALID_MONTH',
  'PROVIDER_BLOCKED',
  'FX_UNAVAILABLE',
]

export interface MonthParams {
  origin: string
  destination: string
  month: string
  refresh?: boolean
}

interface ErrorBody {
  code?: unknown
  message?: unknown
}

export class ApiError extends Error {
  code: ApiErrorCode
  status: number

  constructor(code: ApiErrorCode, status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

const toErrorCode = (value: unknown): ApiErrorCode =>
  KNOWN_CODES.find((code) => code === value) ?? 'UNKNOWN'

const readErrorBody = async (response: Response): Promise<ErrorBody> => {
  try {
    const body: unknown = await response.json()
    return typeof body === 'object' && body !== null ? body : {}
  } catch {
    return {}
  }
}

const toApiError = async (response: Response): Promise<ApiError> => {
  const body = await readErrorBody(response)
  const message = typeof body.message === 'string' ? body.message : response.statusText
  return new ApiError(toErrorCode(body.code), response.status, message)
}

const request = async <T>(url: string, signal?: AbortSignal): Promise<T> => {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError('NETWORK', 0, error.message)
    }
    throw error
  }
  if (!response.ok) {
    throw await toApiError(response)
  }
  return (await response.json()) as T
}

export const fetchMonth = (params: MonthParams, signal?: AbortSignal): Promise<MonthResponse> => {
  const search = new URLSearchParams({
    origin: params.origin,
    destination: params.destination,
    month: params.month,
  })
  if (params.refresh) {
    search.set('refresh', 'true')
  }
  return request<MonthResponse>(`/api/month?${search.toString()}`, signal)
}

export const fetchPlaces = (query: string, signal?: AbortSignal): Promise<Place[]> =>
  request<Place[]>(`/api/places?q=${encodeURIComponent(query)}`, signal)

export const fetchFx = (signal?: AbortSignal): Promise<FxResponse> =>
  request<FxResponse>('/api/fx/usd-ars', signal)

export const errorCodeOf = (error: unknown): ApiErrorCode => (error instanceof ApiError ? error.code : 'UNKNOWN')
