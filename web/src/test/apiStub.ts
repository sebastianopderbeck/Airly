import type { Mock } from 'vitest'

type ApiReply = Response | Promise<Response>

export interface ApiRoutes {
  month?: (params: URLSearchParams) => ApiReply
  fx?: () => ApiReply
  places?: (params: URLSearchParams) => ApiReply
}

export type FetchMock = Mock<(input: RequestInfo | URL) => Promise<Response>>

export interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
}

const ORIGIN = 'http://localhost'

const toUrl = (input: RequestInfo | URL): URL =>
  new URL(input instanceof Request ? input.url : input.toString(), ORIGIN)

export const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const notFound = (): Response => jsonResponse({ code: 'NOT_FOUND' }, 404)

const reply = async (routes: ApiRoutes, url: URL): Promise<Response> => {
  if (url.pathname === '/api/month') return routes.month?.(url.searchParams) ?? notFound()
  if (url.pathname === '/api/fx/usd-ars') return routes.fx?.() ?? notFound()
  if (url.pathname === '/api/places') return routes.places?.(url.searchParams) ?? notFound()
  return notFound()
}

export const stubApi = (routes: ApiRoutes): FetchMock => {
  const fetchMock: FetchMock = vi.fn((input: RequestInfo | URL) => reply(routes, toUrl(input)))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export const requestsTo = (fetchMock: FetchMock, pathname: string): URL[] =>
  fetchMock.mock.calls.map(([input]) => toUrl(input)).filter((url) => url.pathname === pathname)

export const deferred = <T>(): Deferred<T> => {
  let resolve: (value: T) => void = () => undefined
  const promise = new Promise<T>((settle) => {
    resolve = settle
  })
  return { promise, resolve }
}
