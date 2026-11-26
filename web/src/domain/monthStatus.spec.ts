import { monthNotice, monthStatus } from './monthStatus'
import type { MonthStatusInput } from './monthStatus'

const input = (overrides: Partial<MonthStatusInput> = {}): MonthStatusInput => ({
  hasRoute: true,
  hasData: false,
  isFetching: false,
  errorCode: null,
  ...overrides,
})

describe('monthStatus', () => {
  it('asks for a destination before anything else', () => {
    expect(monthStatus(input({ hasRoute: false, errorCode: 'PROVIDER_BLOCKED' }))).toBe('noRoute')
  })

  it('reports a blocked search without data', () => {
    expect(monthStatus(input({ errorCode: 'PROVIDER_BLOCKED' }))).toBe('blocked')
  })

  it('reports any other failure without data', () => {
    expect(monthStatus(input({ errorCode: 'NETWORK' }))).toBe('failed')
    expect(monthStatus(input({ errorCode: 'UNKNOWN_PLACE' }))).toBe('failed')
  })

  it('is loading while the month has no data and no error', () => {
    expect(monthStatus(input({ isFetching: true }))).toBe('loading')
    expect(monthStatus(input())).toBe('loading')
  })

  it('is loading again while retrying after an error', () => {
    expect(monthStatus(input({ errorCode: 'PROVIDER_BLOCKED', isFetching: true }))).toBe('loading')
  })

  it('keeps showing the data even if a later fetch failed', () => {
    expect(monthStatus(input({ hasData: true, errorCode: 'PROVIDER_BLOCKED' }))).toBe('ready')
    expect(monthStatus(input({ hasData: true, isFetching: true }))).toBe('ready')
  })
})

describe('monthNotice', () => {
  it('asks for a destination without retry', () => {
    expect(monthNotice('noRoute')).toMatchObject({ title: 'Elegí un destino para ver el mes', canRetry: false })
  })

  it('explains the Google block and offers a retry', () => {
    expect(monthNotice('blocked')).toMatchObject({
      title: 'Google pidió verificación y bloqueó la búsqueda',
      description: 'Esperá unos minutos y probá de nuevo.',
      canRetry: true,
    })
  })

  it('explains a generic failure and offers a retry', () => {
    expect(monthNotice('failed')).toMatchObject({ title: 'No pudimos traer los precios', canRetry: true })
    expect(monthNotice('failed')?.description).toBeUndefined()
  })

  it('has no notice while loading or ready', () => {
    expect(monthNotice('loading')).toBeNull()
    expect(monthNotice('ready')).toBeNull()
  })
})
