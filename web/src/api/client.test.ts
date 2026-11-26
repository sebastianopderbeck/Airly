import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, errorCodeOf, fetchFx, fetchMonth, fetchPlaces } from './client'
import { makeFx, makeMonth } from '../test/fixtures'

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const stubFetch = (impl: () => Promise<Response>) => {
  const fetchMock = vi.fn((_url: string, _init?: RequestInit) => impl())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchMonth', () => {
  it('builds the url without refresh by default', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(makeMonth()))
    await fetchMonth({ origin: 'BUE', destination: 'MAD', month: '2027-03' })
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/month?origin=BUE&destination=MAD&month=2027-03')
  })

  it('appends refresh=true when requested', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(makeMonth()))
    await fetchMonth({ origin: 'BUE', destination: 'MAD', month: '2027-03', refresh: true })
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      '/api/month?origin=BUE&destination=MAD&month=2027-03&refresh=true',
    )
  })

  it('passes the abort signal to fetch', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(makeMonth()))
    const controller = new AbortController()
    await fetchMonth({ origin: 'BUE', destination: 'MAD', month: '2027-03' }, controller.signal)
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ signal: controller.signal })
  })

  it('rejects with the backend error code and status', async () => {
    stubFetch(async () => jsonResponse({ code: 'PROVIDER_BLOCKED', message: 'blocked' }, 503))
    const error = await fetchMonth({ origin: 'BUE', destination: 'MAD', month: '2027-03' }).catch(
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ code: 'PROVIDER_BLOCKED', status: 503, message: 'blocked' })
  })

  it('maps a validation body without code to UNKNOWN', async () => {
    stubFetch(async () => jsonResponse({ detail: [{ msg: 'field required' }] }, 422))
    await expect(
      fetchMonth({ origin: 'BUE', destination: 'MAD', month: '2027-03' }),
    ).rejects.toMatchObject({ code: 'UNKNOWN', status: 422 })
  })

  it('maps a thrown TypeError to NETWORK', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(
      fetchMonth({ origin: 'BUE', destination: 'MAD', month: '2027-03' }),
    ).rejects.toMatchObject({ code: 'NETWORK', status: 0 })
  })
})

describe('fetchPlaces', () => {
  it('encodes the query', async () => {
    const fetchMock = stubFetch(async () => jsonResponse([]))
    await fetchPlaces('buenos aires')
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/places?q=buenos%20aires')
  })
})

describe('fetchFx', () => {
  it('returns the parsed body', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(makeFx()))
    await expect(fetchFx()).resolves.toEqual(makeFx())
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/fx/usd-ars')
  })
})

describe('errorCodeOf', () => {
  it('returns the code of an api error', () => {
    expect(errorCodeOf(new ApiError('PROVIDER_BLOCKED', 503, 'blocked'))).toBe('PROVIDER_BLOCKED')
  })

  it('returns UNKNOWN for any other error', () => {
    expect(errorCodeOf(new SyntaxError('bad json'))).toBe('UNKNOWN')
    expect(errorCodeOf('boom')).toBe('UNKNOWN')
  })
})
