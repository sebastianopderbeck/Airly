import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import type { RenderHookResult } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { jsonResponse, requestsTo, stubApi } from '../../test/apiStub'
import { makeFx } from '../../test/fixtures'
import useFx from './useFx'
import type { FxState } from './useFx'

interface WrapperProps {
  children: ReactNode
}

const RETRY_WINDOW_MS = 10_000

const fxDown = (): Response => jsonResponse({ code: 'FX_UNAVAILABLE', message: 'down' }, 503)

const renderUseFx = (): RenderHookResult<FxState, unknown> => {
  const queryClient = new QueryClient()
  const Wrapper = ({ children }: WrapperProps): React.JSX.Element => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return renderHook(() => useFx(true), { wrapper: Wrapper })
}

const waitOutRetries = async (): Promise<void> => {
  await act(() => vi.advanceTimersByTimeAsync(RETRY_WINDOW_MS))
}

describe('useFx', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('retries a failed quote before giving up on pesos', async () => {
    const replies = [fxDown, () => jsonResponse(makeFx())]
    const fetchMock = stubApi({ fx: () => (replies.shift() ?? fxDown)() })
    const { result } = renderUseFx()
    await waitOutRetries()
    expect(result.current.isUnavailable).toBe(false)
    expect(result.current.rates).toEqual({ tarjeta: 1550, oficial: 1190 })
    expect(requestsTo(fetchMock, '/api/fx/usd-ars')).toHaveLength(2)
  })

  it('marks the quote unavailable after two retries', async () => {
    const fetchMock = stubApi({ fx: fxDown })
    const { result } = renderUseFx()
    await waitOutRetries()
    expect(result.current.isUnavailable).toBe(true)
    expect(result.current.rates).toBeNull()
    expect(requestsTo(fetchMock, '/api/fx/usd-ars')).toHaveLength(3)
  })
})
